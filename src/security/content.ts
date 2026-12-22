// Barreira para formatos comuns. Texto livre ainda pode conter dados pessoais.
export function looksSensitive(value: string): boolean {
    return /\b(?:senha|password|token|api[_-]?key|secret)\s*[:=]|\bbearer\s+\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[\w.+-]{1,64}@[\w.-]{1,253}\.[a-z]{2,}\b/i.test(value);
}

export function printable(value: string): string {
    return value.replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]/g, "");
}
