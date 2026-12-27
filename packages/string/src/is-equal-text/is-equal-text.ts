import { stripDiacritics } from "../utils/diacritics.util.js";
import { readLocale, toLowerCaseIn } from "../utils/locale.util.js";
import { limitMarkRuns } from "../utils/normalize.util.js";
import type { IsEqualTextArgumentsType } from "./is-equal-text.type.js";

/**
 * Reports whether two texts are equal after Unicode normalization.
 *
 * Both texts are normalized to NFC first, so a composed letter equals the same
 * letter written with a combining mark. `ignoreCase` then compares with the
 * case rules of `locale`, or with the locale-independent rules when there is
 * none, and reads a Greek final sigma as `σ`. `ignoreDiacritics` then strips
 * Latin diacritics. Only the first 30 combining marks of a run are compared,
 * which is more than any real letter has, so that a long run is read in linear
 * time. Nothing throws and the inputs are not mutated.
 *
 * @example
 * isEqualText({ first: "café", second: "cafe\u0301" }) // true
 * isEqualText({ first: "Hello", second: "hello", ignoreCase: true }) // true
 * isEqualText({ first: "Café", second: "Cafe", ignoreDiacritics: true }) // true
 * @see {@link getSimilarity} Scores how close two texts are.
 * @see {@link removeDiacritics} Strips the Latin diacritics this comparison can ignore.
 */
export function isEqualText({
    first,
    second,
    ignoreCase = false,
    ignoreDiacritics = false,
    locale,
}: IsEqualTextArgumentsType): boolean {
    let left = limitMarkRuns(first).normalize("NFC");
    let right = limitMarkRuns(second).normalize("NFC");
    if (ignoreCase) {
        const tags = readLocale(locale);
        // A Greek final sigma is the same letter as `σ`.
        left = toLowerCaseIn(left, tags).replaceAll("ς", "σ");
        right = toLowerCaseIn(right, tags).replaceAll("ς", "σ");
    }
    if (ignoreDiacritics) {
        left = stripDiacritics(left);
        right = stripDiacritics(right);
    }

    return left === right;
}
