import type { ToolRisk } from "../core/tool";
import type { Origin } from "./securityPolicy";

export type ActionState = "RECEIVED" | "PENDING_CONFIRMATION" | "AUTHORIZED" |
    "RUNNING" | "COMPLETED" | "DENIED" | "CANCELLED" | "EXPIRED" | "FAILED" | "UNKNOWN_RESULT";

export interface AuditEvent {
    timestamp: string;
    sessionId: string;
    actionId: number;
    tool: string;
    origin: Origin;
    risk: ToolRisk | "unclassified";
    decision: "allow" | "confirm" | "deny";
    state: ActionState;
    reason?: string;
}

export interface AuditLogger {
    record(event: Readonly<AuditEvent>): void;
}

export class MemoryAuditLogger implements AuditLogger {
    #events: Readonly<AuditEvent>[] = [];

    record(event: Readonly<AuditEvent>): void {
        if (this.#events.length === 512) this.#events.shift();
        this.#events.push(Object.freeze({ ...event }));
    }

    snapshot(): readonly Readonly<AuditEvent>[] {
        return [...this.#events];
    }
}
