import assert from "node:assert/strict";
import { test } from "node:test";
import { boundedLines } from "../src/cli/boundedLines";

async function read(...chunks: Uint8Array[]) {
    const lines = [];
    async function* source() { yield* chunks; }
    for await (const line of boundedLines(source())) lines.push(line);
    return lines;
}

test("descarta linha excessiva inteira e retoma apenas após LF", async () => {
    const chunk = Buffer.alloc(32_768, 97);
    assert.deepEqual(await read(chunk, chunk, Buffer.from("sim 123456\najuda\n")), [null, "ajuda"]);
    assert.deepEqual(await read(Buffer.from("a".repeat(4097))), [null]);
});

test("aceita UTF-8 fragmentado no limite e recusa controle ou sequência inválida", async () => {
    const text = "界".repeat(4096);
    const bytes = Buffer.from(text + "\r\n");
    assert.deepEqual(await read(bytes.subarray(0, 1), bytes.subarray(1),
        Buffer.from([255, 10]), Buffer.from("sim\rtexto\nfim")), [text, null, null, "fim"]);
});

test("caractere suplementar ocupa duas unidades e excesso sem LF é descartado", async () => {
    const line = "🌞".repeat(2048);
    assert.deepEqual(await read(Buffer.from(line + "\n" + line + "x")), [line, null]);
});
