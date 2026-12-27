import type { ParseNumberArgumentsType } from "./parse-number.type.js";

/** A sign, digits with an optional decimal point, and an optional exponent. */
const decimalPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

/**
 * Reads a plain decimal number from text.
 *
 * Unlike `Number` and `parseFloat`, the whole text must be a decimal number:
 * empty text, `0x1f`, `1,000`, `Infinity` and trailing text give `undefined`.
 * Spaces around the number are ignored.
 *
 * @example
 * parseNumber(" -2.5 ") // -2.5
 * parseNumber("12px") // undefined
 * parseNumber({ text: "1.5", integer: true }) // undefined
 * @see {@link parseLocaleNumber} Reads digit groups and other locales.
 */
export function parseNumber(
    input: string | ParseNumberArgumentsType,
): number | undefined {
    const { text, integer = false } =
        typeof input === "string" ? { text: input } : input;
    const trimmed = text.trim();
    if (!decimalPattern.test(trimmed)) return undefined;

    const value = Number(trimmed);
    if (!Number.isFinite(value) || (integer && !Number.isInteger(value))) {
        return undefined;
    }

    return value;
}
