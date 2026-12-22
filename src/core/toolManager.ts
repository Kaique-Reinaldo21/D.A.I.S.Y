import type { Tool, ToolSchema } from "./tool";
import { authorize, canonicalName } from "../security/securityPolicy";

function freezeSchema(value: unknown): void {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return;
    Object.freeze(value);
    for (const child of Object.values(value)) freezeSchema(child);
}

export class ToolManager {
    #tools = new Map<string, Tool>();
    #commands = new Map<string, Tool>();

    #sealed = false;

    seal(): void {
        this.#sealed = true;
    }

    register(tool: Tool): void {
        if (this.#sealed) throw new Error("Catálogo fechado.");
        const commands = [tool.name, ...tool.aliases].map(command => command.trim().toLowerCase());
        if (!canonicalName(tool.name) || commands.some(command => !command || this.#commands.has(command))) {
            throw new Error("Nome ou alias de ferramenta inválido ou em uso.");
        }
        const schema = structuredClone(tool.schema);
        freezeSchema(schema);
        tool = Object.freeze({ ...tool, aliases: [...tool.aliases], schema });
        Object.freeze(tool.aliases);
        this.#tools.set(tool.name, tool);
        for (const command of commands) this.#commands.set(command, tool);
    }

    resolve(command: string): Tool | undefined {
        return this.#commands.get(command) ?? this.list().find(tool => tool.match?.(command));
    }

    getByName(name: string): Tool | undefined {
        return this.#tools.get(name);
    }

    listModelSchemas(): ToolSchema[] {
        return this.list().flatMap(tool =>
            tool.schema && authorize(tool, "model") === "allow" ? [tool.schema] : []);
    }

    list(): Tool[] {
        return [...this.#tools.values()];
    }
}
