import type { ToolSchema } from "../../core/tool";
import { ownFields } from "../../security/argumentValidator";
import { canonicalName } from "../../security/securityPolicy";
import { requestOllama } from "../ollamaTransport";

export type RouteDecision =
    | { action: "CHAT"; reasoning: string }
    | { action: "TOOL_CALL"; toolName: string; parameters: unknown; reasoning: string };

export function parseRouteDecision(value: unknown): RouteDecision | null {
    const fields = ownFields(value, 4);
    if (!fields) return null;
    const reasoning = fields.get("reasoning");
    if (typeof reasoning !== "string" || reasoning.length > 512) return null;

    const action = fields.get("action");
    if (action === "CHAT" && fields.size === 2) return { action, reasoning };

    const toolName = fields.get("toolName");
    const parameters = fields.get("parameters");
    if (action !== "TOOL_CALL" || fields.size !== 4 || !canonicalName(toolName) || !ownFields(parameters, 16)) {
        return null;
    }
    return { action, toolName, parameters, reasoning };
}

function routeFormat(names: string[]) {
    const reasoning = { type: "string", maxLength: 512 };
    const chat = {
        type: "object", additionalProperties: false,
        properties: { action: { const: "CHAT" }, reasoning },
        required: ["action", "reasoning"]
    };
    if (!names.length) return chat;
    const query = {
        type: "object", additionalProperties: false,
        properties: {
            action: { const: "TOOL_CALL" },
            toolName: { type: "string", enum: names },
            parameters: { type: "object", properties: {}, additionalProperties: false },
            reasoning
        },
        required: ["action", "toolName", "parameters", "reasoning"]
    };
    return { oneOf: [chat, query] };
}

export async function runRouterAgent(
    userMessage: string, tools: ToolSchema[], signal?: AbortSignal, request = requestOllama
): Promise<RouteDecision | null> {
    const names = tools.map(tool => tool.function.name);
    const catalog = tools.map(tool => `- ${tool.function.name}: ${tool.function.description}`).join("\n");
    const examples = tools.map(({ function: { name, description } }) => {
        const intent = name === "memory_info" ? "RAM livre, memória usada ou total" :
            name === "system_info" ? "sistema operacional, plataforma, arquitetura ou CPU" : description;
        return JSON.stringify({ action: "TOOL_CALL", toolName: name, parameters: {}, reasoning: intent });
    });
    const content = await request({
        format: routeFormat(names),
        messages: [
            {
                role: "system",
                content: `Classifique a mensagem. Não responda à pergunta. Produza só JSON.
Use CHAT para conversa, histórias, perguntas gerais e qualquer dúvida de classificação.
Exemplo: {"action":"CHAT","reasoning":"Pergunta geral"}.
Use TOOL_CALL somente para um pedido explícito de consultar dados atuais deste computador.
Nesse caso inclua toolName do catálogo, parameters vazio {} e reasoning curto.
Catálogo de consultas permitidas:
${catalog}
Exemplos de consulta por assunto:
${examples.join("\n")}`
            },
            { role: "user", content: userMessage }
        ]
    }, undefined, undefined, signal);

    try {
        const value: unknown = JSON.parse(content);
        const decision = parseRouteDecision(value);
        if (!decision) return null;
        if (decision.action === "TOOL_CALL" &&
            (!names.includes(decision.toolName) || !ownFields(decision.parameters, 0))) return null;
        // O único objeto aninhado permitido é vazio. Conte as chaves antes
        // de aceitar o resultado, pois JSON.parse sobrescreve chaves repetidas.
        const keys = content.replace(/"(?:[^"\\]|\\.)*"/g, "").match(/:/g);
        return keys?.length === Object.keys(decision).length ? decision : null;
    } catch {
        return null;
    }
}
