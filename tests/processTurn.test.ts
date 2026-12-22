import assert from "node:assert/strict";
import { test } from "node:test";

import { ToolSession } from "../src/cli/toolSession";
import { SecurityManager } from "../src/security/securityManager";
import { createOpenApplicationTool } from "../src/tools/openApplication";
import { processTurn } from "../src/cli/processTurn";
import { ToolManager } from "../src/core/toolManager";
import type { Tool } from "../src/core/tool";
import { exitTool } from "../src/tools/exit";
import { greetingTool } from "../src/tools/greeting";
import { createHelpTool } from "../src/tools/help";

function confirmation(result: { output: string }): string {
    const answer = result.output.match(/sim [0-9]{6}/)?.[0];
    assert.ok(answer);
    return answer;
}

function fixture(decision: unknown = { action: "CHAT", reasoning: "" }) {
    const tools = new ToolManager();
    const routeCalls: string[] = [];
    const chatCalls: Array<string | null> = [];
    const offeredTools: string[] = [];
    const effects: string[] = [];
    let localCalls = 0;

    tools.register(exitTool);
    tools.register(greetingTool);
    tools.register(createHelpTool(tools));
    tools.register(createOpenApplicationTool(async app => {
        localCalls++;
        if (app.command === "/snap/bin/discord") throw new Error("falha simulada");
        effects.push(app.command);
    }));

    const session = new ToolSession(tools, new SecurityManager(name => tools.getByName(name)), true);
    const run = (message: string) => processTurn(message, {
        tools, session,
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

    assert.equal((await run("Uma pergunta")).output, "Modelo local > Resposta simulada");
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
        risk: "safe",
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
    assert.equal((await run(" ")).awaitInput, true);
    const prompt = await run("  FiReFoX  ");
    assert.match(prompt.output, /Autorizar.*firefox/);
    assert.equal(localCalls(), 0);
    assert.deepEqual(effects, []);
    assert.match((await run(confirmation(prompt))).output, /Processo de abertura/);
    assert.equal(localCalls(), 1);
    assert.deepEqual(effects, ["/usr/bin/flatpak"]);
    assert.deepEqual(routeCalls, []);
    assert.deepEqual(chatCalls, []);
});

test("cancelamento normalizado descarta a solicitação sem invocar a ferramenta", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    await run("abrir");
    assert.match((await run("  CANCELAR  ")).output, /cancelada/);
    assert.equal(localCalls(), 0);
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, []);

    await run("firefox");
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, ["firefox"]);
});

test("alias de saída tem prioridade durante entrada pendente", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    await run("abrir firefox");
    const result = await run("  QuIt  ");
    assert.equal(result.shouldExit, true);
    assert.match(result.output, /Encerrando/);
    assert.equal(localCalls(), 0);
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, []);
});

test("erro da ferramenta confirmada é reportado e libera o próximo turno", async () => {
    const { run, routeCalls, effects, localCalls } = fixture();

    const prompt = await run("abrir discord");
    assert.match((await run(confirmation(prompt))).output, /Falha ao executar/);
    assert.deepEqual(routeCalls, []);

    await run("Uma pergunta");
    assert.deepEqual(routeCalls, ["Uma pergunta"]);
    assert.deepEqual(effects, []);
    assert.equal(localCalls(), 1);
});

test("Router nunca recebe nem consegue executar a ferramenta de abertura", async () => {
    const { run, offeredTools, effects, routeCalls, chatCalls, localCalls } = fixture({
        action: "TOOL_CALL",
        toolName: "open_application",
        parameters: { appName: "firefox" },
        reasoning: ""
    });

    assert.match((await run("Pode iniciar o navegador?")).output, /bloqueada/);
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
        parameters: {},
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
            return { output: "RAM local", modelOutput: "RAM simulada" };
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

    assert.equal((await run("Quanta memória tenho?")).output, "Modelo local > RAM simulada");
    assert.deepEqual(offeredTools, ["memory_info"]);
    assert.deepEqual(routeCalls, ["Quanta memória tenho?"]);
    assert.deepEqual(chatCalls, ["Quanta memória tenho?"]);
    assert.equal(reads, 1);
});

test("decisões malformadas são descartadas antes de chegar ao executor ou ao chat", async () => {
    for (const decision of [
        null, { action: "EXEC", reasoning: "" },
        { action: "CHAT", reasoning: "", origin: "cli" },
        { action: "TOOL_CALL", toolName: "memory_info", parameters: [], reasoning: "" },
        { action: "TOOL_CALL", toolName: "memory_info", parameters: {}, reasoning: "", sessionId: "inventada" }
    ]) {
        const { run, chatCalls, localCalls } = fixture(decision);
        assert.match((await run("pergunta")).output, /Resposta inválida/);
        assert.deepEqual(chatCalls, []);
        assert.equal(localCalls(), 0);
    }
});

test("cancelar durante a confirmação impede aprovação posterior", async () => {
    const { run, effects, routeCalls } = fixture();
    await run("abrir firefox");
    assert.match((await run("cancelar")).output, /cancelada/);
    assert.match((await run("sim")).output, /Nenhuma confirmação/);
    assert.deepEqual(effects, []);
    assert.deepEqual(routeCalls, []);
});

test("sessão sem terminal interativo recusa confirmação e sessão fechada não roteia", async () => {
    const tools = new ToolManager();
    let calls = 0;
    tools.register(createOpenApplicationTool(async () => { calls++; }));
    const session = new ToolSession(tools, new SecurityManager(name => tools.getByName(name)));
    assert.match((await session.local("abrir firefox"))!.output, /terminal interativo/);
    await session.local("sim");
    assert.equal(calls, 0);
    session.close();
    assert.ok(await session.local("pergunta"));
});

test("dados protegidos e entradas excessivas não chegam ao Router nem ao chat", async () => {
    const { run, routeCalls, chatCalls } = fixture();
    for (const message of ["senha=simulada", "teste@example.invalid", "a".repeat(4097)]) await run(message);
    assert.deepEqual(routeCalls, []);
    assert.deepEqual(chatCalls, []);
});

test("código cancelado não é encaminhado ao modelo e sim isolado não autoriza", async () => {
    const { run, effects, routeCalls, chatCalls } = fixture();
    const code = confirmation(await run("abrir firefox"));
    assert.ok((await run("sim")).awaitInput);
    await run("cancelar");
    await run(code);
    assert.deepEqual([effects, routeCalls, chatCalls], [[], [], []]);
});

test("falha após despacho impede nova abertura e preserva comandos locais", async () => {
    const { run, localCalls } = fixture();
    const code = confirmation(await run("abrir discord"));
    assert.match((await run(code)).output, /desconhecido/);
    assert.match((await run("abrir firefox")).output, /bloqueada/);
    assert.match((await run("ajuda")).output, /Lista/);
    assert.equal(localCalls(), 1);
});
