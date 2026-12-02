import type { Tool, ToolArguments, ToolResult, ToolSchema } from "./tool";

const modelReadOnlyTools = new Set(["system_info", "memory_info"]);

export class ToolManager {

    private tools = new Map<string, Tool>();

    private pendingTool?: Tool;

    register(tool: Tool): void {

        const commands = [
            tool.name,
            ...tool.aliases
        ];

        for (const command of commands) {
            this.tools.set(
                this.normalize(command),
                tool
            );
        }
    }

    // Apenas localiza; match() deve atuar como um predicado sem efeitos colaterais.
    resolve(input: string): Tool | undefined {

        const command = this.normalize(input);

        return this.tools.get(command) ?? this.list().find(
            tool => tool.match?.(command)
        );
    }

    getByName(name: string): Tool | undefined {

        const normalizedName = this.normalize(name);

        return this.list().find(tool =>
            this.normalize(tool.name) === normalizedName ||
            (tool.schema !== undefined &&
                this.normalize(tool.schema.function.name) === normalizedName)
        );
    }

    async execute(input: string): Promise<ToolResult | null> {
        const command = this.normalize(input);
        const registeredCommand = this.tools.get(command);

        if (this.pendingTool && command === "cancelar") {
            this.pendingTool = undefined;
            return { output: "D.A.I.S.Y > Solicitação cancelada." };
        }

        // Durante uma solicitação pendente, os aliases de saída têm prioridade.
        const tool = registeredCommand?.name === "exit"
            ? registeredCommand
            : this.pendingTool ?? this.resolve(command);

        this.pendingTool = undefined;
        if (!tool) {
            return null;
        }

        const result = await tool.execute(command);
        if (result.awaitInput && !result.shouldExit) {
            this.pendingTool = tool;
        }
        return result;
    }

    listModelSchemas(): ToolSchema[] {
        return this.list().flatMap(tool => {
            const schema = tool.schema;
            return schema && this.isModelReadOnly(tool) ? [schema] : [];
        });
    }

    async executeModelQuery(
        name: string,
        args?: ToolArguments
    ): Promise<ToolResult | null> {
        const tool = this.getByName(name);
        if (!tool || tool.schema?.function.name !== name || !this.isModelReadOnly(tool)) {
            return null;
        }

        return tool.execute(args);
    }

    private isModelReadOnly(tool: Tool): boolean {
        return tool.risk === "safe" &&
            tool.schema?.function.name === tool.name &&
            modelReadOnlyTools.has(tool.name);
    }

    list(): Tool[] {
        return [...new Set(this.tools.values())];
    }

    private normalize(command: string): string {
        return command
            .trim()
            .toLowerCase();
    }
}
