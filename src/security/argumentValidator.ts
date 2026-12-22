import { types } from "node:util";

import type { ToolArguments, ToolParameter, ToolSchema } from "../core/tool";

const forbidden = new Set(["__proto__", "constructor", "prototype"]);

export function ownFields(value: unknown, limit: number): Map<string, unknown> | null {
    if (typeof value !== "object" || value === null || types.isProxy(value)) return null;
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return null;

    const keys = Reflect.ownKeys(value);
    if (keys.length > limit) return null;

    const fields = new Map<string, unknown>();
    for (const key of keys) {
        if (typeof key !== "string" || forbidden.has(key)) return null;
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) return null;
        fields.set(key, descriptor.value);
    }
    return fields;
}

function validValue(value: unknown, rule: ToolParameter): boolean {
    switch (rule.type) {
        case "string":
            return typeof value === "string" &&
                value.length <= (rule.maxLength ?? 256) &&
                (!rule.enum || rule.enum.includes(value));
        case "number":
            return typeof value === "number" && Number.isFinite(value) &&
                (!rule.integer || Number.isSafeInteger(value)) &&
                value >= (rule.min ?? Number.MIN_SAFE_INTEGER) &&
                value <= (rule.max ?? Number.MAX_SAFE_INTEGER);
        case "boolean":
            return typeof value === "boolean";
    }
}

export function validateArguments(
    value: unknown,
    schema?: ToolSchema
): Readonly<ToolArguments> | null {
    const fields = ownFields(value, 16);
    const parameters = schema?.function.parameters;
    const properties = parameters?.properties ?? {};
    if (!fields || parameters?.required?.some(key => !fields.has(key))) return null;

    for (const [key, argument] of fields) {
        if (!Object.hasOwn(properties, key) || !validValue(argument, properties[key])) return null;
    }
    return Object.freeze(Object.fromEntries(fields));
}
