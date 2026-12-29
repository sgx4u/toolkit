import { compareCodeUnits } from "./compare-code-units.util.js";

/**
 * Writes a value as JSON with every object's keys in code-unit order, so the
 * same data always gives the same text.
 */
export function toStableJson(value: unknown, indent?: string): string {
    return JSON.stringify(value, sortKeys, indent);
}

/** A `JSON.stringify` replacer that puts the keys of an object in order. */
function sortKeys(_key: string, value: unknown): unknown {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return value;
    }

    const entries = Object.entries(value).sort(([left], [right]) =>
        compareCodeUnits(left, right),
    );

    return Object.fromEntries(entries);
}
