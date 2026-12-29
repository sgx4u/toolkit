import {
    englishFalsyWords,
    englishTruthyWords,
} from "../constants/english-words.constants.js";
import { readLocaleWords } from "../utils/locale-words.util.js";
import type { ParseBooleanArgumentsType } from "./parse-boolean.type.js";

/**
 * Reads a boolean from a boolean, a `1` or `0`, or a yes or no word.
 *
 * The call takes the value itself or one arguments object; an argument that is
 * an object is the arguments object, so pass data that may be an object as
 * `{ value: data }`. A boolean is returned as it is, `1` is
 * `true` and `0` is `false`. A string is trimmed and lower-cased, then it is
 * `true` when it is an English truthy word, a truthy word of the locale or one
 * of `truthyWords`, and `false` in the same way for the falsy words. The truthy
 * side is checked first, so a word on both sides is `true`. Anything else, such
 * as `null`, `""`, another string or number, an array or a `bigint`, gives
 * `fallback`. No `value` throws and no input is mutated.
 *
 * @decision A word on both the truthy and the falsy side is `true` and nothing throws, because the truthy side is checked first.
 * @example
 * parseBoolean(" YES ") // true
 * parseBoolean(0) // false
 * parseBoolean({ value: "Oui", locale: "fr" }) // true
 * parseBoolean({ value: "maybe", fallback: false }) // false
 * parseBoolean("maybe") // undefined
 * @see {@link formatBoolean} Writes a boolean as a word.
 * @see {@link getBooleanWords} Lists the words this function recognises.
 */
export function parseBoolean(
    input: ParseBooleanArgumentsType & { fallback: boolean },
): boolean;
export function parseBoolean(
    input: ParseBooleanArgumentsType,
): boolean | undefined;
// An object with a `value` is an arguments object, so a wrong option of it is a
// type error and not some other value to read.
export function parseBoolean<Value>(
    value: Value extends { value: unknown } ? never : Value,
): boolean | undefined;
export function parseBoolean(input: unknown): boolean | undefined {
    const {
        value,
        locale,
        truthyWords = [],
        falsyWords = [],
        fallback,
    }: ParseBooleanArgumentsType = typeof input === "object" && input !== null
        ? (input as ParseBooleanArgumentsType)
        : { value: input };

    if (typeof value === "boolean") return value;
    if (value === 1) return true;
    if (value === 0) return false;
    if (typeof value !== "string") return fallback;

    const { truthy = [], falsy = [] } = readLocaleWords(locale) ?? {};
    const text = normalizeWord(value);

    // Only the custom words are normalized: the built-in ones are stored
    // trimmed and in lower case.
    const customTruthy = truthyWords.map(normalizeWord);
    if ([...englishTruthyWords, ...truthy, ...customTruthy].includes(text)) {
        return true;
    }

    const customFalsy = falsyWords.map(normalizeWord);
    if ([...englishFalsyWords, ...falsy, ...customFalsy].includes(text)) {
        return false;
    }

    return fallback;
}

/** Trims a word and makes it lower case. */
function normalizeWord(word: string): string {
    return word.trim().toLowerCase();
}
