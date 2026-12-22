import assert from "node:assert/strict";
import { test } from "node:test";
import { runRouterAgent } from "../src/ai/agents/routerAgent";
import { requestOllama } from "../src/ai/ollamaTransport";
import { memoryInfoTool } from "../src/tools/memoryInfo";

const catalog = [memoryInfoTool.schema!];
const question = "Na história fictícia, o dragão se chama Lume. Qual é o nome do dragão? Responda apenas com o nome.";
const query = { action: "TOOL_CALL", toolName: "memory_info", parameters: {}, reasoning: "RAM" };

test("regressão Lume: TOOL_CALL sem reasoning é recusado sem nova tentativa", async () => {
    let requests = 0;
    const result = await runRouterAgent(question, catalog, undefined, async () => {
        requests++;
        return '{"action":"TOOL_CALL","toolName":"memory_info","parameters":{}}';
    });
    assert.equal(result, null);
    assert.equal(requests, 1);
});

test("Router transmite schema fechado, catálogo restrito e temperatura zero", async () => {
    const result = await runRouterAgent("RAM livre?", catalog, undefined, payload =>
        requestOllama(payload, async (_, init) => {
            assert.equal(typeof init?.body, "string");
            const body = JSON.parse(String(init?.body));
            assert.deepEqual(body.options, { num_predict: 512, temperature: 0 });
            const [chat, tool] = body.format.oneOf;
            assert.deepEqual(chat.required, ["action", "reasoning"]);
            assert.equal(chat.additionalProperties, false);
            assert.deepEqual(tool.required, ["action", "toolName", "parameters", "reasoning"]);
            assert.equal(tool.additionalProperties, false);
            assert.deepEqual(tool.properties.toolName.enum, ["memory_info"]);
            assert.equal(tool.properties.parameters.additionalProperties, false);
            return Response.json({ done: true, done_reason: "stop",
                message: { role: "assistant", content: JSON.stringify(query) } });
        }));
    assert.deepEqual(result, query);
});

test("catálogo vazio só permite CHAT e preserva pontuação na justificativa", async () => {
    const chat = { action: "CHAT", reasoning: 'História: "Lume"' };
    assert.deepEqual(await runRouterAgent(question, [], undefined, async payload => {
        assert.doesNotMatch(JSON.stringify(payload), /"oneOf"|"toolName"/);
        return JSON.stringify(chat);
    }), chat);
    assert.equal(await runRouterAgent(question, [], undefined, async () => JSON.stringify(query)), null);
});

test("recusa ambiguidades, parâmetros extras, nomes fora do catálogo e JSON truncado", async () => {
    for (const content of [
        '{"action":"TOOL_CALL","action":"CHAT","reasoning":"x"}',
        '{"action":"CHAT","reasoning":"x","reason\\u0069ng":"y"}',
        '{"action":"CHAT"',
        JSON.stringify({ ...query, toolName: "system_info" }),
        JSON.stringify({ ...query, parameters: { extra: true } }),
        JSON.stringify({ ...query, reasoning: "x".repeat(513) })
    ]) assert.equal(await runRouterAgent(question, catalog, undefined, async () => content), null);
});

test("done_reason length impede o uso até de JSON sintaticamente válido", async () => {
    await assert.rejects(requestOllama({}, async () => Response.json({
        done: true, done_reason: "length", message: { role: "assistant", content: JSON.stringify(query) }
    })), /ambígua/);
});
