import type { ParseCompactNumberArgumentsType } from "./parse-compact-number.type.js";
import { readCompactMultiplier } from "../utils/compact-number.util.js";
import { directionMarks } from "../constants/direction-marks.constant.js";
import { multiplyDecimals } from "../utils/decimal.util.js";
import { parseLocaleNumber } from "../parse-locale-number/parse-locale-number.js";

/**
 * Reads a short number such as `1.2K` or `2.5 lakh`.
 *
 * The number is one the locale writes, and a suffix may follow it. A suffix is
 * what `Intl.NumberFormat` compact notation writes after a number in the locale,
 * short or long, or one of `K`, `M`, `Mn`, `B`, `Bn`, `T`, `Tn`, `thousand`,
 * `million`, `billion`, `trillion`, `lakh`, `lakhs`, `lac`, `lacs`, `Cr`,
 * `crore`, `crores` and `lakh crore`, in any letter case, but not `CR` in
 * capitals, which a ledger writes for a credit. Where the two differ,
 * the locale wins, so `B` in Turkish is a thousand, and where a locale has two
 * suffixes that differ by letter case alone, such as `m` and `M` in Tongan, the
 * case written counts. A word that compact notation writes before the number,
 * as `elfu 2` in Swahili, is read in its locale too. A number without either is
 * read as it is. The number is written in digits, so a word alone, such as the
 * French `mille`, is not read. A word that the locale writes for two sizes
 * gives `undefined`, as the word for a crore does in Nepali and Bengali, where
 * `Intl` writes it after another size too, and a word for 10^16 or more, such as
 * the Japanese `京`, is not read. The result is exact in decimal. Any
 * other word, a currency sign or other text gives `undefined`, and so does a
 * locale that is not a valid language tag, such as `de_DE`.
 *
 * @decision A `T` in German, Dutch, Norwegian, Polish and Swedish gives `undefined` unless `Intl` writes it there, because its readers take it for a thousand and not for a trillion.
 * @example
 * parseCompactNumber("1.1M") // 1100000
 * parseCompactNumber("2.5 lakh") // 250000
 * parseCompactNumber({ text: "1,2 Mio.", locale: "de" }) // 1200000
 * parseCompactNumber({ text: "elfu 2", locale: "sw" }) // 2000
 * parseCompactNumber("5 km") // undefined
 * @see {@link parseLocaleNumber} Reads a number written in full.
 */
export function parseCompactNumber(
    input: string | ParseCompactNumberArgumentsType,
): number | undefined {
    const { text, locale = "en" } =
        typeof input === "string" ? { text: input } : input;
    const characters = [...text.replace(directionMarks, "").trim()];
    const end = findNumberEnd(characters);
    const { prefix, number } = splitPrefix(characters.slice(0, end).join(""));
    const value = parseLocaleNumber({ text: number, locale });
    const suffix = characters.slice(end).join("").trim();
    if (value === undefined || (prefix === "" && suffix === "")) return value;

    const multiplier = readCompactMultiplier(suffix, locale, prefix);

    return multiplier === undefined
        ? undefined
        : multiplyDecimals(value, multiplier);
}

/** The index after the last digit, or 0 when there is no digit. */
function findNumberEnd(characters: string[]): number {
    let end = characters.length;
    while (end > 0 && !/\p{Nd}/u.test(characters[end - 1] as string)) {
        end -= 1;
    }

    return end;
}

/**
 * The word before the first digit of `text`, and the number without it, which
 * keeps a sign written on either side of the word.
 */
function splitPrefix(text: string): { prefix: string; number: string } {
    const digit = text.search(/\p{Nd}/u);
    const head = text.slice(0, Math.max(digit, 0));
    // Up to the last sign, dot or space: a Dzongkha word ends with a mark.
    const word = /\p{L}(?:[^]*[^\s+\-−.])?/u.exec(head);
    if (word === null) return { prefix: "", number: text };

    const signBefore = head.slice(0, word.index).trim();
    const signAfter = head.slice(word.index + word[0].length).trim();

    return {
        prefix: word[0],
        number: signBefore + signAfter + text.slice(head.length),
    };
}
