import { looksSensitive, printable } from "./content";
import { clearTimeout, setTimeout } from "node:timers";
import { randomInt, randomUUID } from "node:crypto";

import type { Tool, ToolArguments, ToolResult, ToolRisk } from "../core/tool";
import { ownFields, validateArguments } from "./argumentValidator";
import { type ActionState, type AuditLogger, MemoryAuditLogger } from "./auditLogger";
import { authorize, canonicalName, type Origin } from "./securityPolicy";

interface ActionRequest {
    sessionId: string;
    actionId: number;
    origin: Origin;
    toolName: string;
    args: unknown;
}

interface Action {
    sessionId: string;
    actionId: number;
    origin: Origin;
    tool: Tool;
    args: Readonly<ToolArguments>;
}

interface Pending {
    action: Action;
    attempts: number;
    answer: string;
    expiresAt: number;
    timer: ReturnType<typeof setTimeout>;
}

interface Session {
    lastAction: number;
    running?: AbortController;
    pending?: Pending;
    expiredAction?: number;
}

const denied = { output: "D.A.I.S.Y > Ação bloqueada pela política de segurança." };
const auditFailure = { output: "D.A.I.S.Y > Auditoria indisponível. A ação não foi iniciada." };

export class SecurityManager {
    #sessions = new Map<string, Session>();
    #inFlight = 0;
    #effect: "idle" | "running" | "unknown" = "idle";

    constructor(
        private readonly findTool: (name: string) => Tool | undefined,
        private readonly audit: AuditLogger = new MemoryAuditLogger(),
        private readonly now = () => performance.timeOrigin + performance.now(),
        private readonly confirmationMs = 30_000,
        private readonly executionMs = 10_000
    ) {}

    openSession(): string {
        if (this.#sessions.size >= 32) throw new Error("Limite de sessões atingido.");
        const id = randomUUID();
        this.#sessions.set(id, { lastAction: 0 });
        return id;
    }

    closeSession(id: string): void {
        this.cancel(id);
        this.#sessions.delete(id);
    }

    private expire(session: Session): boolean {
        const pending = session.pending;
        if (!pending || this.now() < pending.expiresAt) return false;
        clearTimeout(pending.timer);
        session.pending = undefined;
        session.expiredAction = pending.action.actionId;
        this.record(pending.action, "EXPIRED", "deny", "confirmation_expired");
        return true;
    }

    pendingAction(id: string): number | undefined {
        const session = this.#sessions.get(id);
        // A CLI precisa receber o ID mesmo quando a próxima resposta já chegou tarde.
        return session?.pending?.action.actionId ?? session?.expiredAction;
    }

    cancel(id: string): void {
        const session = this.#sessions.get(id);
        if (!session) return;
        session.running?.abort();
        this.expire(session);
        session.expiredAction = undefined;
        if (!session.pending) return;
        const { action, timer } = session.pending;
        clearTimeout(timer);
        session.pending = undefined;
        this.record(action, "CANCELLED", "deny", "cancelled");
    }

    async execute(request: ActionRequest): Promise<ToolResult> {
        const fields = ownFields(request, 5);
        if (fields?.size !== 5 ||
            !["sessionId", "actionId", "origin", "toolName", "args"].every(key => fields.has(key)) ||
            (request.origin !== "cli" && request.origin !== "model")) return denied;
        const session = this.#sessions.get(request.sessionId);
        if (!session || !Number.isSafeInteger(request.actionId) || request.actionId < 1) {
            return denied;
        }

        const tool = canonicalName(request.toolName) ? this.findTool(request.toolName) : undefined;
        const identity = {
            sessionId: request.sessionId,
            actionId: request.actionId,
            origin: request.origin,
            tool: tool?.name ?? "[desconhecida]",
            risk: this.classification(tool)
        };
        if (request.actionId <= session.lastAction) {
            this.log(identity, "DENIED", "deny", "duplicate_action");
            return denied;
        }

        // IDs são monotônicos. O maior ID permanece reservado até encerrar a sessão.
        session.lastAction = request.actionId;
        this.expire(session);
        if (session.running || session.pending || !tool || tool.name !== request.toolName) {
            this.log(identity, "DENIED", "deny", tool ? "busy_or_invalid_tool" : "unknown_tool");
            return denied;
        }

        const decision = authorize(tool, request.origin);
        if (decision === "deny") {
            this.log(identity, "DENIED", "deny", "policy");
            return denied;
        }

        const args = validateArguments(request.args, tool.schema);
        if (!args) {
            this.log(identity, "DENIED", "deny", "invalid_arguments");
            return { output: "D.A.I.S.Y > Argumentos inválidos ou aplicativo fora da lista permitida." };
        }

        const action: Action = { ...request, tool, args };
        if (decision === "confirm" && this.#effect !== "idle") return this.blockEffect(action);
        if (!this.record(action, "RECEIVED", decision)) return auditFailure;
        if (decision === "confirm") {
            const details = Object.entries(args).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join(", ");
            if (!this.record(action, "PENDING_CONFIRMATION", decision)) return auditFailure;
            session.expiredAction = undefined;
            const expiresAt = this.now() + this.confirmationMs;
            const timer = setTimeout(() => this.expire(session), this.confirmationMs);
            timer.unref();
            const answer = `sim ${randomInt(100000, 1000000)}`;
            session.pending = { action, answer, attempts: 0, expiresAt, timer };
            return {
                output: `D.A.I.S.Y > Autorizar ${tool.name} (${details})? [${answer}/não]`,
                awaitInput: true
            };
        }
        return this.run(session, action);
    }

    async respond(
        sessionId: string,
        actionId: number,
        origin: Origin,
        response: string
    ): Promise<ToolResult> {
        const session = this.#sessions.get(sessionId);
        if (!session || !Number.isSafeInteger(actionId) || actionId < 1) return denied;
        const identity = { sessionId, actionId, origin, tool: "[confirmação]", risk: "unclassified" } as const;
        if (origin !== "cli") {
            this.log(identity, "DENIED", "deny", "untrusted_confirmation");
            return denied;
        }
        this.expire(session);
        if (session.expiredAction === actionId) {
            session.expiredAction = undefined;
            return { output: "D.A.I.S.Y > Confirmação expirada." };
        }
        const pending = session.pending;
        if (!pending || pending.action.actionId !== actionId) {
            this.log(identity, "DENIED", "deny", "confirmation_not_pending");
            return denied;
        }

        if (typeof response !== "string" || response.length > 4096) return denied;
        const answer = response.trim().toLowerCase();
        if (answer !== pending.answer && answer !== "não" && answer !== "nao") {
            if (++pending.attempts >= 3) {
                this.cancel(sessionId);
                return denied;
            }
            return { output: "D.A.I.S.Y > Use o código exibido com sim, não ou cancelar.", awaitInput: true };
        }
        clearTimeout(pending.timer);
        session.pending = undefined;
        if (answer !== pending.answer) {
            this.record(pending.action, "DENIED", "deny", "user_refused");
            return { output: "D.A.I.S.Y > Solicitação recusada." };
        }
        return this.run(session, pending.action);
    }

    private blockEffect(action: Action): ToolResult {
        this.record(action, "DENIED", "deny", "effect_conflict");
        return { output: "D.A.I.S.Y > Ação bloqueada. Há uma operação em curso ou sem resultado confirmado." };
    }

    private async run(session: Session, action: Action): Promise<ToolResult> {
        if (this.#inFlight >= 8) {
            this.record(action, "DENIED", "deny", "execution_limit");
            return denied;
        }

        const sensitive = action.tool.risk === "confirmation";
        if (sensitive && this.#effect !== "idle") return this.blockEffect(action);
        if (sensitive) this.#effect = "running";
        const controller = new AbortController();
        session.running = controller;
        if (!this.record(action, "AUTHORIZED", "allow") || !this.record(action, "RUNNING", "allow")) {
            session.running = undefined;
            if (sensitive) this.#effect = "idle";
            return auditFailure;
        }

        this.#inFlight++;
        let stopDeadline = () => {};
        let dispatched = false;
        const completion = Promise.resolve().then(() => {
            controller.signal.throwIfAborted();
            dispatched = true;
            return action.tool.execute(action.args, controller.signal);
        }).finally(() => {
            this.#inFlight--;
            session.running = undefined;
        });
        const deadline = new Promise<undefined>(resolve => {
            const timer = setTimeout(() => {
                resolve(undefined);
                controller.abort();
            }, this.executionMs);
            stopDeadline = () => clearTimeout(timer);
        });

        try {
            const result = await Promise.race([completion, deadline]);
            if (!result) {
                if (sensitive) this.#effect = "unknown";
                const recorded = this.record(action, "UNKNOWN_RESULT", "allow", "execution_timeout");
                return {
                    output: "D.A.I.S.Y > Tempo de execução excedido. Resultado desconhecido." +
                        (recorded ? "" : " Falha ao registrar o resultado na auditoria.")
                };
            }
            controller.signal.throwIfAborted();
            const fields = ownFields(result, 5);
            const output = fields?.get("output");
            if (typeof output !== "string" || output.length > 16_384) throw new Error();
            if (action.origin === "model") {
                const projection = fields?.get("modelOutput");
                if (typeof projection !== "string" || projection.length > 1024 ||
                    looksSensitive(projection)) throw new Error();
                return this.reportOutcome(action, "COMPLETED", {
                    output: printable(projection), modelOutput: printable(projection)
                });
            }
            return this.reportOutcome(action, "COMPLETED", {
                ...result, output: printable(output),
                shouldExit: action.tool.name === "exit" && result.shouldExit === true
            });
        } catch {
            if (sensitive && dispatched) {
                this.#effect = "unknown";
                this.record(action, "UNKNOWN_RESULT", "allow", "effect_uncertain");
                return { output: "D.A.I.S.Y > Falha ao executar a ferramenta. Resultado desconhecido. Verifique o efeito antes de reiniciar." };
            }
            if (controller.signal.aborted) {
                this.record(action, dispatched ? "UNKNOWN_RESULT" : "CANCELLED", "allow", "interrupted");
                return { output: "D.A.I.S.Y > Execução interrompida. Verifique possíveis efeitos." };
            }
            return this.reportOutcome(action, "FAILED", {
                output: "D.A.I.S.Y > Falha ao executar a ferramenta."
            });
        } finally {
            if (sensitive && this.#effect === "running") this.#effect = "idle";
            stopDeadline();
        }
    }

    private reportOutcome(action: Action, state: "COMPLETED" | "FAILED", result: ToolResult): ToolResult {
        if (this.record(action, state, "allow")) return result;
        return { ...result, output: `${result.output}\nD.A.I.S.Y > Falha ao registrar o resultado na auditoria.` };
    }

    private classification(tool?: Tool): ToolRisk | "unclassified" {
        const risk = tool?.risk;
        return risk === "safe" || risk === "confirmation" || risk === "critical" ? risk : "unclassified";
    }

    private record(action: Action, state: ActionState, decision: "allow" | "confirm" | "deny", reason?: string): boolean {
        return this.log({
            sessionId: action.sessionId,
            actionId: action.actionId,
            origin: action.origin,
            tool: action.tool.name,
            risk: this.classification(action.tool)
        }, state, decision, reason);
    }

    private log(
        identity: { sessionId: string; actionId: number; tool: string; origin: Origin; risk: ReturnType<SecurityManager["classification"]> },
        state: ActionState,
        decision: "allow" | "confirm" | "deny",
        reason?: string
    ): boolean {
        try {
            this.audit.record({
                timestamp: new Date(this.now()).toISOString(),
                sessionId: identity.sessionId,
                actionId: identity.actionId,
                tool: identity.tool,
                origin: identity.origin === "model" ? "model" : "cli",
                risk: identity.risk,
                decision, state, reason
            });
            return true;
        } catch {
            return false;
        }
    }
}
