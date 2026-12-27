import type { FromBaseArgumentsType } from "./from-base.type.js";

/** The prefix a base may carry. */
const prefixes: Readonly<Record<number, string>> = {
    2: "0b",
    8: "0o",
    16: "0x",
};

/**
 * Reads an integer written in a base from 2 to 36.
 *
 * Unlike `parseInt`, every character must be a digit of the base: spaces and
 * trailing text are refused. The prefix `0b`, `0o` or `0x` is accepted for its
 * own base. Text that is not such a number, a base outside 2 to 36, or a value
 * past the safe integer range gives `undefined`.
 *
 * @example
 * fromBase({ text: "0xff", base: 16 }) // 255
 * fromBase({ text: "-1010", base: 2 }) // -10
 * fromBase({ text: "12abc", base: 10 }) // undefined
 * @see {@link parseNumber} Reads decimal text.
 */
export function fromBase({
    text,
    base,
}: FromBaseArgumentsType): number | undefined {
    if (!Number.isInteger(base) || base < 2 || base > 36) return undefined;

    // Lower case turns the Kelvin sign into `k`, a digit of the larger bases.
    if (!/^-?[\da-z]*$/i.test(text)) return undefined;

    const negative = text.startsWith("-");
    let digits = text.slice(negative ? 1 : 0).toLowerCase();
    const prefix = prefixes[base];
    if (prefix !== undefined && digits.startsWith(prefix)) {
        digits = digits.slice(prefix.length);
    }
    if (digits === "") return undefined;

    let value = 0;
    for (const character of digits) {
        const digit = "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(character);
        value = value * base + digit;
        if (digit >= base || !Number.isSafeInteger(value)) {
            return undefined;
        }
    }

    return negative ? -value : value;
}
