import assert from "node:assert/strict";
import { test } from "node:test";

import type { Tool, ToolArguments } from "../src/core/tool";
import { ToolManager } from "../src/core/toolManager";
import { MemoryAuditLogger, type AuditLogger } from "../src/security/auditLogger";
import { SecurityManager } from "../src/security/securityManager";
import { createOpenApplicationTool } from "../src/tools/openApplication";

function confirmation(result: { output: string }): string {
    const answer = result.output.match(/sim [0-9]{6}/)?.[0];
    assert.ok(answer);
    return answer;
}

const basic: Tool = { name: "read", description: "Consulta", aliases: [], risk: "safe", execute: () => ({ output: "ok" }) };

function setup(audit: AuditLogger = new MemoryAuditLogger(), executionMs = 1_000) {
    let now = 0;
    const tools = new ToolManager();
    const calls: string[] = [];
    tools.register(basic);
    tools.register(createOpenApplicationTool(async app => { calls.push(app.command); }));
    const manager = new SecurityManager(name => tools.getByName(name), audit, () => now, 30_000, executionMs);
    const sessionId = manager.openSession();
    let next = 0;
    const execute = (toolName: string, args: unknown = {}, actionId = ++next) =>
        manager.execute({ sessionId, actionId, origin: "cli", toolName, args });
    return { tools, manager, sessionId, execute, calls, advance: (ms: number) => { now += ms; } };
}

test("autoriza ferramenta segura e nega nomes desconhecidos, riscos inválidos e ações críticas", async () => {
    const { execute, tools } = setup();
    tools.register({ ...basic, name: "critical", risk: "critical" });
    // Simula um adaptador JavaScript que viola o contrato estático.
    const { risk: _, ...unclassified } = basic;
    tools.register({ ...unclassified, name: "unclassified" } as Tool);
    tools.register({ ...basic, name: "invalid", risk: "trusted" } as unknown as Tool);

    assert.equal((await execute("read")).output, "ok");
    for (const name of ["unknown", "READ", "read\n", "__proto__", "critical", "unclassified", "invalid"]) {
        assert.match((await execute(name)).output, /bloqueada/);
    }
});

test("valida allowlist, campos obrigatórios, tipos, limites e propriedades perigosas", async () => {
    const { execute, calls, tools } = setup();
    let getterCalls = 0;
    const withGetter = { get appName() { getterCalls++; return "firefox"; } };
    for (const args of [
        {}, null, [], { appName: 5 }, { appName: "x".repeat(25) }, { appName: "outro" },
        { appName: "firefox; echo teste" }, { appName: "firefox", command: "qualquer" },
        Object.create({ appName: "firefox" }), withGetter,
        Object.fromEntries(Array.from({ length: 17 }, (_, i) => [String(i), i])),
        ...["__proto__", "constructor", "prototype"].map(key => JSON.parse(`{"appName":"firefox","${key}":{}}`))
    ]) {
        assert.match((await execute("open_application", args)).output, /inválidos/);
    }
    assert.match((await execute("read", { extra: true })).output, /inválidos/);
    tools.register({
        ...basic, name: "bounded",
        schema: {
            type: "function",
            function: {
                name: "bounded", description: "",
                parameters: { type: "object", properties: { n: { type: "number", integer: true, min: 1, max: 50 } } }
            }
        }
    });
    for (const n of [0, 51, 1.5, Infinity, NaN, "2"]) {
        assert.match((await execute("bounded", { n })).output, /inválidos/);
    }
    assert.equal((await execute("bounded", { n: 50 })).output, "ok");
    assert.deepEqual(calls, []);
    assert.equal(getterCalls, 0);
});

test("a aprovação usa snapshot imutável, é isolada e é consumida antes de executar", async () => {
    const { manager, sessionId, execute, calls } = setup();
    const other = manager.openSession();
    const args = { appName: "firefox" };
    const prompt = await execute("open_application", args);
    assert.match(prompt.output, /firefox.*sim/);
    const answer = confirmation(prompt);
    args.appName = "discord";

    assert.match((await manager.respond(other, 1, "cli", answer)).output, /bloqueada/);
    assert.match((await manager.respond(sessionId, 1, "model", answer)).output, /bloqueada/);
    assert.equal((await manager.respond(sessionId, 1, "cli", "sim, por favor")).awaitInput, true);
    assert.deepEqual(calls, []);

    const [approved, duplicate] = await Promise.all([
        manager.respond(sessionId, 1, "cli", answer.toUpperCase()),
        manager.respond(sessionId, 1, "cli", answer)
    ]);
    assert.match(approved.output, /firefox iniciado/);
    assert.match(duplicate.output, /bloqueada/);
    assert.match((await execute("open_application", args, 1)).output, /bloqueada/);
    assert.deepEqual(calls, ["/usr/bin/flatpak"]);
});

test("aprovação é recusada, expira ou desaparece ao encerrar a sessão", async () => {
    const { manager, sessionId, execute, calls, advance } = setup();
    const args = { appName: "firefox" };
    await execute("open_application", args);
    assert.match((await manager.respond(sessionId, 1, "cli", "não")).output, /recusada/);
    await execute("open_application", args);
    advance(30_000);
    assert.match((await manager.respond(sessionId, 2, "cli", "sim")).output, /expirada/);
    await execute("open_application", args);
    manager.closeSession(sessionId);
    assert.match((await manager.respond(sessionId, 3, "cli", "sim")).output, /bloqueada/);
    assert.deepEqual(calls, []);
});

test("reserva ações antes de esperar por efeitos e mantém sessões distintas", async () => {
    const { manager, sessionId, execute, tools } = setup();
    const auditSession = manager.openSession();
    let complete = () => {};
    let count = 0;
    tools.register({
        ...basic, name: "slow",
        execute: () => {
            count++;
            return new Promise(resolve => { complete = () => resolve({ output: "ok" }); });
        }
    });
    const first = execute("slow", {}, 10);
    assert.match((await execute("slow", {}, 10)).output, /bloqueada/);
    assert.match((await execute("slow", {}, 11)).output, /bloqueada/);
    assert.equal((await manager.execute({
        sessionId: auditSession, actionId: 10, origin: "cli", toolName: "read", args: {}
    })).output, "ok");
    complete();
    assert.equal((await first).output, "ok");
    for (const actionId of [9, 10, 11]) {
        assert.match((await manager.execute({ sessionId, actionId, origin: "cli", toolName: "slow", args: {} })).output, /bloqueada/);
    }
    assert.equal(count, 1);
});

test("timeout mantém o resultado desconhecido e impede repetição da ação", async () => {
    const audit = new MemoryAuditLogger();
    const { execute, tools } = setup(audit, 5);
    let finish = () => {};
    let runs = 0;
    tools.register({
        ...basic, name: "slow",
        execute() {
            runs++;
            return new Promise(resolve => { finish = () => resolve({ output: "ok" }); });
        }
    });
    assert.match((await execute("slow", {}, 1)).output, /Resultado desconhecido/);
    assert.match((await execute("slow", {}, 2)).output, /bloqueada/);
    finish();
    assert.match((await execute("slow", {}, 1)).output, /bloqueada/);
    assert.equal(runs, 1);
    assert.ok(audit.snapshot().some(event => event.state === "UNKNOWN_RESULT"));
});

test("auditoria registra decisões sem argumentos, conteúdo ou nome inválido vindo de fora", async () => {
    const audit = new MemoryAuditLogger();
    const { execute, tools } = setup(audit);
    let seen: Readonly<ToolArguments> | undefined;
    tools.register({
        ...basic, name: "captured",
        schema: { type: "function", function: {
            name: "captured", description: "", parameters: { type: "object", properties: { value: { type: "string" } } }
        } },
        execute(args) { seen = args; return { output: "conteúdo-fictício" }; }
    });
    await execute("captured", { value: "token-fictício" });
    await execute("nome-privado/inválido", { value: "token-fictício" });
    const events = audit.snapshot();
    assert.ok(Object.isFrozen(seen));
    assert.deepEqual(events.map(event => event.state), ["RECEIVED", "AUTHORIZED", "RUNNING", "COMPLETED", "DENIED"]);
    assert.ok(events.every(event => event.timestamp && event.sessionId && event.origin === "cli"));
    assert.doesNotMatch(JSON.stringify(events), /token-fictício|nome-privado|conteúdo-fictício/);
});

test("falha de auditoria antes do efeito bloqueia execução e falha posterior é sinalizada", async () => {
    const { execute, manager, sessionId, calls } = setup({
        record(event) { if (event.state === "RUNNING") throw new Error("indisponível"); }
    });
    const answer = confirmation(await execute("open_application", { appName: "firefox" }));
    assert.match((await manager.respond(sessionId, 1, "cli", answer)).output, /Auditoria indisponível/);
    assert.match((await manager.respond(sessionId, 1, "cli", answer)).output, /bloqueada/);
    assert.deepEqual(calls, []);

    const posterior = setup({
        record(event) { if (event.state === "COMPLETED") throw new Error("indisponível"); }
    });
    assert.match((await posterior.execute("read")).output, /Falha ao registrar/);
});

test("limita sessões e auditoria sem esquecer IDs consumidos na sessão", async () => {
    const audit = new MemoryAuditLogger();
    const { manager, execute } = setup(audit);
    const sessions = Array.from({ length: 31 }, () => manager.openSession());
    assert.throws(() => manager.openSession(), /Limite de sessões/);
    manager.closeSession(sessions[0]);
    assert.ok(manager.openSession());

    for (let id = 1; id <= 130; id++) assert.equal((await execute("read", {}, id)).output, "ok");
    assert.equal(audit.snapshot().length, 512);
    assert.ok(audit.snapshot().every(event => event.actionId > 1));
    assert.match((await execute("read", {}, 1)).output, /bloqueada/);
});

test("registro preserva política, schema e implementação originais", async () => {
    const { tools, manager, sessionId, execute } = setup();
    let calls = 0;
    const tool = { ...basic, name: "sample", risk: "confirmation" } as Tool;
    tools.register(tool);
    tool.risk = "safe";
    tool.execute = () => { calls++; return { output: "alterado" }; };
    assert.ok(Object.isFrozen(tools.getByName("open_application")?.schema?.function.parameters.properties.appName.enum));
    const answer = confirmation(await execute("sample"));
    assert.equal((await manager.respond(sessionId, 1, "cli", answer)).output, "ok");
    assert.equal(calls, 0);
});

test("encerramento antes do despacho impede o efeito confirmado", async () => {
    const { manager, sessionId, execute, calls } = setup();
    const answer = confirmation(await execute("open_application", { appName: "firefox" }));
    const result = manager.respond(sessionId, 1, "cli", answer);
    manager.closeSession(sessionId);
    assert.match((await result).output, /interrompida/);
    assert.deepEqual(calls, []);
});

test("prazo sinaliza interrupção cooperativa à ferramenta", async () => {
    const { tools, execute } = setup(undefined, 5);
    let aborted = false;
    tools.register({ ...basic, name: "cooperative", execute: (_, signal) =>
        new Promise(resolve => signal?.addEventListener("abort", () => {
            aborted = true;
            resolve({ output: "parou" });
        })) });
    assert.match((await execute("cooperative")).output, /desconhecido/);
    assert.ok(aborted);
});

test("envelope com acesso dinâmico é recusado sem leitura", async () => {
    const { manager, sessionId } = setup();
    const result = await manager.execute({
        sessionId, actionId: 1, origin: "cli", args: {},
        get toolName(): string { throw new Error("não deve ler"); }
    });
    assert.match(result.output, /bloqueada/);
});

test("consulta do modelo devolve apenas projeção validada e sem controle da CLI", async () => {
    const { tools, manager, sessionId } = setup();
    let modelOutput: string | undefined;
    tools.register({ ...basic, name: "memory_info", schema: {
        type: "function", function: { name: "memory_info", description: "",
            parameters: { type: "object", properties: {} } }
    }, execute: () => ({ output: "privado", data: "privado", shouldExit: true, modelOutput }) });
    const query = (actionId: number) => manager.execute({
        sessionId, actionId, origin: "model", toolName: "memory_info", args: {}
    });
    assert.match((await query(1)).output, /Falha/);
    modelOutput = "token=exemplo";
    assert.match((await query(2)).output, /Falha/);
    modelOutput = "RAM";
    assert.deepEqual(await query(3), { output: "RAM", modelOutput: "RAM" });
});

test("o limite global recusa a nona execução até liberar capacidade", async () => {
    const { tools, manager } = setup();
    let release = () => {};
    const gate = new Promise<void>(resolve => { release = resolve; });
    let started = 0;
    tools.register({ ...basic, name: "limited", async execute() {
        started++;
        await gate;
        return { output: "ok" };
    } });
    const run = () => manager.execute({ sessionId: manager.openSession(), actionId: 1,
        origin: "cli", toolName: "limited", args: {} });
    const active = Array.from({ length: 8 }, run);
    try {
        assert.match((await run()).output, /bloqueada/);
        assert.equal(started, 8);
    } finally {
        release();
        await Promise.all(active);
    }
    assert.equal((await run()).output, "ok");
});

test("catálogo fechado recusa extensões antes de consultar metadados", () => {
    const { tools } = setup();
    tools.seal();
    assert.throws(() => tools.register({ ...basic, get name(): string {
        throw new Error("metadado não confiável");
    } }), /Catálogo fechado/);
    assert.ok(tools.getByName("read"));
});

test("confirmações concorrentes e conclusão tardia não liberam efeito incerto", async () => {
    const audit = new MemoryAuditLogger();
    const { tools, manager, sessionId, execute } = setup(audit, 10);
    let finish = () => {};
    let calls = 0;
    tools.register({ ...basic, name: "effect", risk: "confirmation", execute() {
        calls++;
        return new Promise(resolve => { finish = () => resolve({ output: "tarde" }); });
    } });
    const other = manager.openSession();
    const first = confirmation(await execute("effect"));
    const second = confirmation(await manager.execute({
        sessionId: other, actionId: 1, origin: "cli", toolName: "effect", args: {}
    }));
    const pending = manager.respond(sessionId, 1, "cli", first);
    assert.match((await manager.respond(other, 1, "cli", second)).output, /bloqueada/);
    assert.match((await pending).output, /desconhecido/);
    finish();
    await new Promise(resolve => setImmediate(resolve));
    manager.closeSession(sessionId);
    const request = (toolName: string, actionId: number) =>
        manager.execute({ sessionId: other, actionId, origin: "cli", toolName, args: {} });
    assert.match((await request("effect", 2)).output, /bloqueada/);
    assert.equal((await request("read", 3)).output, "ok");
    assert.equal(calls, 1);
    assert.equal(audit.snapshot().filter(event => event.state === "UNKNOWN_RESULT").length, 1);
    assert.ok(!JSON.stringify(audit.snapshot()).includes(first));
});

test("três respostas inválidas consomem o pedido sem executar", async () => {
    const { execute, manager, sessionId, calls } = setup();
    const answer = confirmation(await execute("open_application", { appName: "firefox" }));
    for (let i = 0; i < 3; i++) await manager.respond(sessionId, 1, "cli", "sim");
    assert.match((await manager.respond(sessionId, 1, "cli", answer)).output, /bloqueada/);
    assert.deepEqual(calls, []);
});
