import { toJsonData } from "./json.util.js";

/** The longest description of a value, in characters. */
const maxLength = 1000;

/**
 * Writes any value as short text for an error message: a string as it is, an
 * object as JSON without its secret-looking keys and stack traces. A text over
 * 1000 characters is cut and ends in `…`.
 *
 * @example
 * describeValue({ id: 1 }) // '{"id":1}'
 */
export function describeValue(value: unknown): string {
    const text = writeValue(value);

    if (text.length <= maxLength) return text;

    // A cut inside an emoji would leave half of it.
    return `${text.slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, "")}…`;
}

/** The whole description of a value. */
function writeValue(value: unknown): string {
    if (typeof value === "function") return "function";
    if (typeof value !== "object") return String(value);

    return JSON.stringify(toJsonData(value)) ?? "undefined";
}
