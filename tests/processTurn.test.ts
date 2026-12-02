import assert from "node:assert/strict";
import { test } from "node:test";

import type { RouteDecision } from "../src/ai/agents/routerAgent";
import { processTurn } from "../src/cli/processTurn";
import { ToolManager } from "../src/core/toolManager";
import type { Tool } from "../src/core/tool";
import { exitTool } from "../src/tools/exit";
import { greetingTool } from "../src/tools/greeting";
import { createHelpTool } from "../src/tools/help";

function fixture(decision: RouteDecision = { action: "CHAT", reasoning: "" }) {
    const tools = new ToolManager();
    const routeCalls: string[] = [];
    const chatCalls: Array<string | null> = [];
    const offeredTools: string[] = [];
    const effects: string[] = [];
    let localCalls = 0;

    tools.register(exitTool);
    tools.register(greetingTool);
    tools.register(createHelpTool(tools));
    tools.register({
        name: "open_application",
        aliases: ["abrir"],
        description: "Abertura simulada",
        schema: {
            type: "function",
            function: {
                name: "open_application",
                description: "Abertura simulada",
                parameters: { type: "object", properties: {} }
            }
        },
        execute(input) {
            localCalls++;
            if (input === "abrir" || input === "") {
                return { output: "Qual aplicativo?", awaitInput: true };
            }
            if (input === "falhar") {
                throw new Error("falha simulada");
            }
            effects.push(String(input));
            return { output: "Aplicativo simulado" };
        }
    });

    const run = (message: string) => processTurn(message, {
        tools,
        async route(input, schemas) {
            routeCalls.push(input);
            offeredTools.push(...schemas.map(schema => schema.function.name));
            return decision;
        },
        async chat(input, _schemas, responses) {
            chatCalls.push(input);
            return { role: "assistant", content: responses?.[0]?.content ?? "Resposta simulada" };
        }
    });

    return { tools, run, routeCalls, chatCalls, offeredTools, effects, localCalls: () => localCalls };
}

test("comando local, aliases e normalização preservam saudação e ajuda", async () => {
    const { run, routeCalls, chatCalls } = fixture();

    assert.match((await run("  OI  ")).output, /Olá/);
    assert.match((await run("  CoMaNdOs ")).output, /Lista de Comandos/);
    assert.deepEqual(routeCalls, []);
    assert.deepEqual(chatCalls, []);
});

test("entrada desconhecida chega uma vez ao Router e ao chat", async () => {
    const { run, routeCalls, chatCalls, localCalls } = fixture();

    assert.equal((await run("Uma pergunta")).output, "D.A.I.S.Y > Resposta simulada");
    assert.deepEqual(routeCalls, ["Uma pergunta"]);
    assert.deepEqual(chatCalls, ["Uma pergunta"]);
    assert.equal(localCalls(), 0);
});

test("ferramenta local com efeito simulado executa uma única vez", async () => {
    const { run, tools, routeCalls, chatCalls, effects } = fixture({
        action: "TOOL_CALL",
        toolName: "local_effect",
        reasoning: ""
    });

    tools.register({
        name: "local_effect",
        aliases: ["executar simulação"],
        description: "Efeito simulado",
        execute() {
            effects.push("executado");
            return { output: "Resultado local" };
        }
    });

    assert.equal((await run("  EXECUTAR SIMULAÇÃO  ")).output, "Resultado local");
    assert.deepEqual(effects, ["executado"]);
    assert.deepEqual(routeCalls, []);
    assert.deepEqual(chatCalls, []);
});

test("entrada pendente executa a ferramenta uma vez por turno e evita encaminhamento", async () => {
    const { run, routeCalls, chatCalls, effects, localCalls } = fixture();

    assert.equal((await run("  ABRIR  ")).awaitInput, true);
    assert.equal(localCalls(), 1);
    assert.deepEqual(effects, []);
    assert.equal((await run(" ")).awaitInput, true);
    assert.equal(localCalls(), 2);
    assert.equal((await run("  FiReFoX  ")).output, "Aplicativo simulado");
    assert.equal(localCalls(), 3);
    assert.deepEqual(effects, ["firefox"]);
    assert.deepEqual(routeCalls, []);
    assert.deepEqual(chatCalls, []);
});

test("cancelamento normalizado descarta a solicitação sem invocar a ferramenta", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    await run("abrir");
    assert.match((await run("  CANCELAR  ")).output, /cancelada/);
    assert.equal(localCalls(), 1);
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, []);

    await run("firefox");
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, ["firefox"]);
});

test("alias de saída tem prioridade durante entrada pendente", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    await run("abrir");
    const result = await run("  QuIt  ");
    assert.equal(result.shouldExit, true);
    assert.match(result.output, /Encerrando/);
    assert.equal(localCalls(), 1);
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, []);
});

test("erro da ferramenta pendente propaga e libera o próximo turno", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    await run("abrir");
    await assert.rejects(run("falhar"), /falha simulada/);
    assert.deepEqual(routeCalls, []);

    await run("Uma pergunta");
    assert.deepEqual(routeCalls, ["Uma pergunta"]);
    assert.deepEqual(effects, []);
    assert.equal(localCalls(), 2);
});

test("Router nunca recebe nem consegue executar a ferramenta de abertura", async () => {
    const { run, offeredTools, effects, routeCalls, chatCalls, localCalls } = fixture({
        action: "TOOL_CALL",
        toolName: "open_application",
        parameters: { appName: "firefox" },
        reasoning: ""
    });

    assert.match((await run("Pode iniciar o navegador?")).output, /não está disponível/);
    assert.deepEqual(routeCalls, ["Pode iniciar o navegador?"]);
    assert.deepEqual(offeredTools, []);
    assert.deepEqual(chatCalls, []);
    assert.deepEqual(effects, []);
    assert.equal(localCalls(), 0);
});

test("Router pode executar uma consulta de leitura explicitamente permitida", async () => {
    const { tools, run, offeredTools, routeCalls, chatCalls } = fixture({
        action: "TOOL_CALL",
        toolName: "memory_info",
        reasoning: ""
    });
    let reads = 0;
    const query = {
        name: "memory_info",
        aliases: ["ram"],
        description: "Leitura simulada",
        risk: "safe",
        schema: {
            type: "function",
            function: {
                name: "memory_info",
                description: "Leitura simulada",
                parameters: { type: "object", properties: {} }
            }
        },
        execute() {
            reads++;
            return { output: "RAM simulada" };
        }
    } satisfies Tool;
    tools.register(query);
    tools.register({
        ...query,
        name: "network_info",
        aliases: [],
        schema: {
            ...query.schema,
            function: { ...query.schema.function, name: "network_info" }
        }
    });

    assert.equal((await run("Quanta memória tenho?")).output, "D.A.I.S.Y > RAM simulada");
    assert.deepEqual(offeredTools, ["memory_info"]);
    assert.deepEqual(routeCalls, ["Quanta memória tenho?"]);
    assert.deepEqual(chatCalls, [null]);
    assert.equal(reads, 1);
});
