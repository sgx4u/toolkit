import { compareCodeUnits } from "./compare-code-units.util.js";

/**
 * Writes a value as JSON with every object's keys in code-unit order, so
 * the same data always gives the same text. Array order is kept.
 *
 * @param value - Plain JSON data: objects, arrays, strings, numbers, booleans and null.
 * @param indent - Indentation passed to `JSON.stringify`; none by default.
 * @returns The JSON text, without a final newline.
 * @example
 * toStableJson({ b: 1, a: [2, 1] }); // '{"a":[2,1],"b":1}'
 */
export function toStableJson(value: unknown, indent?: string): string {
    return JSON.stringify(value, sortKeys, indent);
}

function sortKeys(_key: string, value: unknown): unknown {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return value;
    }
    const entries = Object.entries(value).sort(([left], [right]) =>
        compareCodeUnits(left, right),
    );
    return Object.fromEntries(entries);
}
