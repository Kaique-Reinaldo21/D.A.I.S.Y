import type { Tool } from "../core/tool";

export type Origin = "cli" | "model";
const modelQueries = new Set(["system_info", "memory_info"]);

export function canonicalName(value: unknown): value is string {
    return typeof value === "string" && /^[a-z][a-z0-9_]{0,63}$/.test(value) &&
        value !== "constructor" && value !== "prototype";
}

export function authorize(tool: Tool, origin: Origin): "allow" | "confirm" | "deny" {
    if (origin === "model") {
        return modelQueries.has(tool.name) && tool.risk === "safe" &&
            tool.schema?.function.name === tool.name ? "allow" : "deny";
    }
    if (origin !== "cli") return "deny";
    if (tool.name === "open_application" && tool.risk !== "confirmation") return "deny";
    if (tool.risk === "safe") return "allow";
    if (tool.risk === "confirmation") return "confirm";
    return "deny";
}
