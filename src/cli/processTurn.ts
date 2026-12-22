import { looksSensitive, printable } from "../security/content";
import type { OllamaChat } from "../ai/ollamaClient";
import { parseRouteDecision } from "../ai/agents/routerAgent";
import type { ToolResult, ToolSchema } from "../core/tool";
import type { ToolManager } from "../core/toolManager";
import type { ToolSession } from "./toolSession";

interface TurnDependencies {
    tools: ToolManager;
    session: ToolSession;
    route: (input: string, schemas: ToolSchema[]) => Promise<unknown>;
    chat: OllamaChat;
}

export async function processTurn(
    message: string,
    { tools, session, route, chat }: TurnDependencies
): Promise<ToolResult> {
    const localResult = await session.local(message);
    if (localResult !== null) return localResult;

    if (looksSensitive(message)) {
        return { output: "D.A.I.S.Y > Remova possíveis credenciais ou dados pessoais antes de enviar." };
    }
    const decision = parseRouteDecision(await route(message, tools.listModelSchemas()));
    if (!decision) return { output: "D.A.I.S.Y > Resposta inválida do Router." };

    if (decision.action === "TOOL_CALL") {
        const result = await session.query(decision.toolName, decision.parameters);
        if (result.modelOutput === undefined) return result;
        const response = await chat(message, [], [{ role: "tool", content: result.modelOutput }]);
        return modelResult(response.content);
    }

    return modelResult((await chat(message)).content);
}

function modelResult(content: string): ToolResult {
    if (typeof content !== "string" || content.length > 8192 || looksSensitive(content)) {
        return { output: "D.A.I.S.Y > Conteúdo do modelo bloqueado." };
    }
    return { output: `Modelo local > ${printable(content).replaceAll("\n", "\n  │ ")}` };
}
