// Um único buffer por leitor. Após excesso, descarte até LF, inclusive o sufixo.
export async function* boundedLines(source: AsyncIterable<Uint8Array>): AsyncGenerator<string | null> {
    const line = new Uint8Array(4096 * 3 + 1);
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    let size = 0;
    let units = 0;
    let overflow = false;

    function take(): string | null {
        try {
            if (overflow) return null;
            const end = size && line[size - 1] === 13 ? size - 1 : size;
            const text = decoder.decode(line.subarray(0, end));
            return text.length <= 4096 && !/[\x00-\x08\x0b-\x1f\x7f]/.test(text) ? text : null;
        } catch {
            return null;
        } finally {
            line.fill(0, 0, size);
            units = 0;
            size = 0;
            overflow = false;
        }
    }

    for await (const chunk of source) {
        for (const byte of chunk) {
            if (byte === 10) {
                yield take();
                continue;
            }
            if (overflow) continue;
            // Conte o início de cada caractere UTF-8. O decoder valida a sequência.
            if (byte !== 13 && (byte & 0xc0) !== 0x80) units += byte >= 0xf0 ? 2 : 1;
            if (units > 4096 || size === line.length) overflow = true;
            else line[size++] = byte;
        }
    }
    if (size || overflow) yield take();
}
