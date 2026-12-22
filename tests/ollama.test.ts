import assert from "node:assert/strict";
import { test } from "node:test";

import { createOllamaChat } from "../src/ai/ollamaClient";
import { requestOllama } from "../src/ai/ollamaTransport";

test("transporte mantém loopback, recusa redirecionamentos e valida resposta", async () => {
    const response = await requestOllama({}, async (url, options) => {
        assert.equal(url, "http://127.0.0.1:11434/api/chat");
        assert.equal(options?.redirect, "error");
        assert.ok(options.signal);
        return Response.json({ done: true, message: { role: "assistant", content: "resposta fictícia" } });
    });
    assert.equal(response, "resposta fictícia");

    await assert.rejects(
        requestOllama({}, async () => Response.json({ done: true, message: { role: "tool", content: 1 } })),
        /Formato de resposta inválido/
    );
    await assert.rejects(
        requestOllama({}, async () => new Response("a".repeat(65_537))),
        /excedeu o limite/
    );
});

test("transporte atribui prazo abortável à chamada do modelo", async () => {
    let receivedSignal: AbortSignal | undefined;
    await assert.rejects(requestOllama({}, async (_url, options) => {
        const signal = options?.signal;
        assert.ok(signal);
        receivedSignal = signal;
        return new Promise((_resolve, reject) => {
            const keepAlive = setTimeout(() => reject(new Error("prazo não aplicado")), 1_000);
            signal.addEventListener("abort", () => {
                clearTimeout(keepAlive);
                reject(signal.reason);
            }, { once: true });
        });
    }, 5), { name: "TimeoutError" });
    assert.equal(receivedSignal?.aborted, true);
});

test("cliente mantém histórico limitado e separado entre instâncias", async () => {
    const requests: object[] = [];
    const fakeRequest = async (payload: object) => {
        requests.push(payload);
        return "resultado fictício";
    };
    const first = createOllamaChat(fakeRequest);
    const second = createOllamaChat(fakeRequest);

    for (let i = 0; i < 12; i++) await first(`entrada A${i}`);
    await second("entrada B");

    assert.match(JSON.stringify(requests.at(-2)), /entrada A10/);
    assert.doesNotMatch(JSON.stringify(requests.at(-2)), /entrada A0"/);
    assert.doesNotMatch(JSON.stringify(requests.at(-1)), /entrada A/);
});

test("recusa resposta parcial, contraditória ou com chamada paralela", async () => {
    const message = { role: "assistant", content: "texto" };
    for (const body of [{ message }, { message, done: false }, { message, done: true, error: "erro" },
        { done: true, message: { ...message, tool_calls: [{}] } }]) {
        await assert.rejects(requestOllama({}, async () => Response.json(body)), /ambígua/);
    }
    await assert.rejects(requestOllama({}, async () => new Response(new Uint8Array([255]))), TypeError);
});

test("interrupção bloqueia novos envios e histórico não repete dados de ferramenta", async () => {
    const controller = new AbortController();
    const requests: object[] = [];
    const chat = createOllamaChat(async payload => { requests.push(payload); return "ok"; }, controller.signal);
    await chat("consulta", [], [{ role: "tool", content: "projeção simulada" }]);
    await chat("outra");
    assert.doesNotMatch(JSON.stringify(requests[1]), /projeção/);
    controller.abort();
    await assert.rejects(chat("fim"), { name: "AbortError" });
    assert.equal(requests.length, 2);
});

test("consulta isolada não envia histórico nem conserva resposta ou pergunta", async () => {
    const requests: object[] = [];
    const chat = createOllamaChat(async payload => {
        requests.push(payload);
        return requests.length === 2 ? "resumo reservado" : "ok";
    });
    await chat("contexto anterior");
    await chat("consulta isolada", [], [{ role: "tool", content: "dados restritos" }]);
    await chat("próximo turno");
    assert.doesNotMatch(JSON.stringify(requests[1]), /contexto anterior/);
    assert.doesNotMatch(JSON.stringify(requests[2]), /resumo reservado|consulta isolada|dados restritos/);
});

test("serviço indisponível não provoca nova tentativa ou retenção da entrada", async () => {
    const requests: object[] = [];
    const chat = createOllamaChat(async payload => {
        requests.push(payload);
        if (requests.length === 1) return requestOllama(payload, async () => new Response("indisponível", { status: 503 }));
        return "ok";
    });
    await assert.rejects(chat("turno descartado"), /indisponível/);
    assert.equal(requests.length, 1);
    await chat("continuar");
    assert.doesNotMatch(JSON.stringify(requests[1]), /turno descartado/);
});
