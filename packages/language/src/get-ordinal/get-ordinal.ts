import type { GetOrdinalArgumentsType } from "./get-ordinal.type.js";

/**
 * Writes an English ordinal such as `1st`, `2nd`, `3rd` or `11th`.
 *
 * The call takes the number itself or one arguments object. `11`, `12` and `13`
 * use `th`. A non-finite count, and one of 10^21 or more, which is written with
 * an exponent, give `undefined`. Nothing throws and no input is mutated.
 *
 * @decision The rules are English only, so there is no `locale` option.
 * @example
 * getOrdinal(1) // "1st"
 * getOrdinal(2) // "2nd"
 * getOrdinal(11) // "11th"
 * getOrdinal({ count: 21 }) // "21st"
 * getOrdinal(Number.POSITIVE_INFINITY) // undefined
 * @see {@link formatCount} Formats a count and an English noun.
 * @see {@link spellNumber} Writes a number in English words.
 */
export function getOrdinal(
    input: number | GetOrdinalArgumentsType,
): string | undefined {
    const count = typeof input === "number" ? input : input.count;
    if (!(Math.abs(count) < 1e21)) return undefined;

    const whole = Math.trunc(count);

    return `${whole}${readSuffix(Math.abs(whole))}`;
}

/** The ordinal suffix of a whole number that is not negative. */
function readSuffix(count: number): string {
    const lastTwo = count % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return "th";

    return ["th", "st", "nd", "rd"][count % 10] ?? "th";
}
