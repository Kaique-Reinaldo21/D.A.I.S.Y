export interface ToolResult {
    output: string;
    modelOutput?: string;

    // Resultado bruto opcional da ferramenta.
    // Futuramente será enviado para a IA.
    data?: unknown;

    shouldExit?: boolean;
    awaitInput?: boolean;
}

export type ToolArguments = Record<string, unknown>;

export interface ToolParameter {
    type: "string" | "number" | "boolean";
    description?: string;
    enum?: readonly string[];
    min?: number;
    max?: number;
    maxLength?: number;
    integer?: boolean;
}

export interface ToolSchema {
    type: "function";

    function: {
        name: string;
        description: string;

        parameters: {
            type: "object";
            properties: Record<string, ToolParameter>;
            required?: string[];
        };
    };
}

export type ToolRisk =
    | "safe"
    | "confirmation"
    | "critical";

export interface Tool {
    name: string;
    aliases: string[];
    description: string;

    schema?: ToolSchema;

    risk: ToolRisk;
    match?(input: string): boolean;
    prepare?(input: string): ToolArguments | undefined;
    inputPrompt?: string;
    execute(input: Readonly<ToolArguments>, signal?: AbortSignal): ToolResult | Promise<ToolResult>;
}
