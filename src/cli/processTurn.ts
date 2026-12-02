import type { chatWithOllama } from "../ai/ollamaClient";
import type { runRouterAgent } from "../ai/agents/routerAgent";
import type { ToolResult } from "../core/tool";
import type { ToolManager } from "../core/toolManager";

interface TurnDependencies {
    tools: ToolManager;
    route: typeof runRouterAgent;
    chat: typeof chatWithOllama;
}

export async function processTurn(
    message: string,
    { tools, route, chat }: TurnDependencies
): Promise<ToolResult> {
    const localResult = await tools.execute(message);
    if (localResult !== null) {
        return localResult;
    }

    const decision = await route(message, tools.listModelSchemas());
    if (decision.action === "TOOL_CALL") {
        const result = typeof decision.toolName === "string"
            ? await tools.executeModelQuery(decision.toolName, decision.parameters)
            : null;

        if (!result) {
            return { output: "D.A.I.S.Y > Esta ferramenta não está disponível para o modelo." };
        }

        const response = await chat(null, [], [{ role: "tool", content: result.output }]);
        return { output: `D.A.I.S.Y > ${response.content}` };
    }

    const response = await chat(message);
    return { output: `D.A.I.S.Y > ${response.content}` };
}
