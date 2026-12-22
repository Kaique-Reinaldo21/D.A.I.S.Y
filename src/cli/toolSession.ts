import type { Tool, ToolResult } from "../core/tool";
import type { ToolManager } from "../core/toolManager";
import type { SecurityManager } from "../security/securityManager";

export class ToolSession {
    readonly #id: string;
    #closed = false;
    #actionId = 0;
    #collecting?: Tool;

    constructor(
        private readonly tools: ToolManager,
        private readonly security: SecurityManager,
        private readonly interactive = false
    ) {
        this.#id = security.openSession();
    }

    close(): void {
        this.#closed = true;
        this.#collecting = undefined;
        this.security.closeSession(this.#id);
    }

    async local(input: string): Promise<ToolResult | null> {
        if (this.#closed || typeof input !== "string") return { output: "D.A.I.S.Y > Entrada indisponível." };
        if (input.length > 4_096) return { output: "D.A.I.S.Y > Entrada muito longa." };
        const command = input.trim().toLowerCase();
        const resolved = this.tools.resolve(command);
        if (resolved?.name === "exit") {
            this.security.cancel(this.#id);
            const result = await this.submit("exit", {}, "cli");
            if (result.shouldExit) this.close();
            return result;
        }
        if (command === "cancelar") {
            this.#collecting = undefined;
            this.security.cancel(this.#id);
            return { output: "D.A.I.S.Y > Solicitação cancelada." };
        }

        const pending = this.security.pendingAction(this.#id);
        if (pending !== undefined) return this.security.respond(this.#id, pending, "cli", command);
        if (/^sim(?:\s|$)/.test(command) || command === "não" || command === "nao") {
            return { output: "D.A.I.S.Y > Nenhuma confirmação pendente." };
        }

        const tool = this.#collecting ?? resolved;
        this.#collecting = undefined;
        if (!tool) return null;

        if (!this.interactive && tool.risk === "confirmation") {
            return { output: "D.A.I.S.Y > Confirmação exige terminal interativo." };
        }
        const args = tool.prepare ? tool.prepare(command) : {};
        if (args === undefined && tool.inputPrompt) {
            this.#collecting = tool;
            return { output: tool.inputPrompt, awaitInput: true };
        }
        return this.submit(tool.name, args, "cli");
    }

    query(name: string, args: unknown): Promise<ToolResult> {
        return this.submit(name, args, "model");
    }

    private submit(toolName: string, args: unknown, origin: "cli" | "model"): Promise<ToolResult> {
        return this.security.execute({
            sessionId: this.#id, actionId: ++this.#actionId, toolName, origin, args
        });
    }
}
