import { ownFields } from "../security/argumentValidator";

export async function requestOllama(
    payload: object,
    send: typeof fetch = fetch,
    timeoutMs = 30_000,
    shutdown?: AbortSignal
): Promise<string> {
    // O fetch do Node pode usar um proxy de ambiente, inclusive para loopback.
    if (process.env.NODE_USE_ENV_PROXY === "1" || process.execArgv.includes("--use-env-proxy") ||
        process.env.NODE_OPTIONS?.includes("--use-env-proxy")) {
        throw new Error("Transporte local exige proxy de ambiente desativado.");
    }
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = shutdown ? AbortSignal.any([timeout, shutdown]) : timeout;
    signal.throwIfAborted();
    const structured = typeof ownFields(payload, 16)?.get("format") === "object";
    const options = structured ? { num_predict: 512, temperature: 0 } : { num_predict: 512 };
    const response = await send("http://127.0.0.1:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, model: "llama3.2:3b", stream: false, options }),
        redirect: "error",
        signal
    });

    if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new Error("Resposta indisponível do Ollama.");
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let body = "";
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > 65_536) {
                throw new Error("Resposta do Ollama excedeu o limite.");
            }
            body += decoder.decode(value, { stream: true });
        }
    } catch (error) {
        await reader.cancel().catch(() => {});
        throw error;
    } finally {
        reader.releaseLock();
    }
    const envelope: unknown = JSON.parse(body + decoder.decode());
    const fields = ownFields(envelope, 32);
    const message = ownFields(fields?.get("message"), 12);
    if (fields?.has("error") || fields?.get("done") !== true || fields.has("tool_calls") ||
        (fields.has("done_reason") && fields.get("done_reason") !== "stop") ||
        message?.has("tool_calls")) throw new Error("Resposta ambígua do Ollama.");
    const content = message?.get("content");
    if (message?.get("role") !== "assistant" || typeof content !== "string" || !content.trim() || content.length > 8_192) {
        throw new Error("Formato de resposta inválido do Ollama.");
    }
    return content;
}
