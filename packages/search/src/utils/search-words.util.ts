import { removeDiacritics } from "@sgx4u/string";
import {
    invisibleCharacterClass,
    removeInvisibleCharacters,
} from "./invisible-characters.util.js";

/**
 * One character with what is read as part of it: its marks and, for Korean
 * written in parts, the vowel and final consonant of the syllable. A flag,
 * written as a pair of indicators, is one too, and so are marks on their own.
 */
export const clusterExpression: RegExp =
    /\p{Regional_Indicator}{2}|\P{M}[\p{M}\u1160-\u11FF]*|\p{M}+/gu;

/**
 * A character of a script that does not put spaces between words. The digits
 * of such a script are not one: a number is whole in every script.
 */
export const unspacedScripts: string =
    "(?!\\p{Nd})[\\p{scx=Han}\\p{scx=Hiragana}\\p{scx=Katakana}\\p{scx=Thai}\\p{scx=Lao}\\p{scx=Khmer}\\p{scx=Myanmar}]";

/**
 * A letter or a digit. The modifier apostrophe U+02BC is a letter to Unicode
 * and is read as an apostrophe here.
 */
const wordCharacter = "(?!\\u02BC)[\\p{L}\\p{N}]";

const unspacedExpression = /* @__PURE__ */ (() =>
    new RegExp(`(?!\\u02BC)${unspacedScripts}`, "u"))();

/**
 * One word, and the one place that says where a word ends for every function
 * that splits words itself. A word is letters, marks and digits, with any
 * invisible character between them. It also ends where a script written
 * without spaces meets another, so `iPhone` is a word of its own inside
 * Japanese. A word of another script may hold apostrophes.
 */
export const searchWordExpression: RegExp =
    /* @__PURE__ */ createWordExpression();

/** Builds the expression of one word. */
function createWordExpression(): RegExp {
    // ASCII is named first, as most text is and its check is cheaper.
    const spaced = `(?:[0-9A-Za-z]|(?!${unspacedScripts})${wordCharacter})`;
    const unspaced = `(?=${unspacedScripts})${wordCharacter}`;
    const inside = `\\p{M}|[${invisibleCharacterClass}]`;
    const run = `${spaced}(?:${spaced}|${inside})*`;

    return new RegExp(
        `${run}(?:['\\u2018\\u2019\\u02BC][${invisibleCharacterClass}]*${run})*|${unspaced}(?:${unspaced}|${inside})*`,
        "gu",
    );
}

/**
 * Lists the words of `text` without case, Latin accents and apostrophes, with
 * full-width letters and digits, and ligatures, as ordinary letters.
 *
 * @example
 * listSearchWords("O'Brien, Café-2") // ["obrien", "cafe", "2"]
 */
export function listSearchWords(text: string): string[] {
    const words = foldSearchText(text).match(searchWordExpression) ?? [];

    return words.map((word) => word.replaceAll("'", ""));
}

/**
 * Writes `text` without case, Latin accents and invisible characters, with
 * full-width letters and digits, and ligatures, as ordinary letters.
 *
 * @example
 * foldSearchText("Éric") // "eric"
 */
export function foldSearchText(text: string): string {
    if (!/\P{ASCII}/u.test(text)) return text.toLowerCase();

    const visible = removeInvisibleCharacters(text);

    return foldCase(removeDiacritics(foldLetterForms(visible)));
}

/**
 * Writes `text` in one form of each letter: a full-width letter or digit, as
 * East Asian keyboards type them, as an ordinary one, a Latin ligature, as PDF
 * files hold them, as its letters, a curly apostrophe, as phones type it, as a
 * straight one, and an accent or a Korean syllable composed (NFC). Marks past
 * 30 in a row are left out: `normalize` takes quadratic time to sort them, and
 * no real letter has more.
 *
 * @example
 * foldLetterForms("ＡＢＣ１ ﬁle") // "ABC1 file"
 */
export function foldLetterForms(text: string): string {
    return text
        .replace(/(?<=\p{M}{30})\p{M}{1,1000}/gu, "")
        .replace(
            /[\uFB00-\uFB06\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g,
            (form) => form.normalize("NFKC"),
        )
        .replace(/[\u2018\u2019\u02BC]/g, "'")
        .normalize("NFC");
}

/**
 * Writes `text` without case. The Greek final sigma is written as any other
 * sigma.
 *
 * @example
 * foldCase("ΟΔΟΣ") // "οδοσ"
 */
export function foldCase(text: string): string {
    return text.toLowerCase().replaceAll("ς", "σ");
}

/**
 * Whether `word` has a letter of a script written without spaces, such as
 * Chinese, Japanese or Thai, so that a part of it can be a word.
 *
 * @example
 * isUnspacedWord("東京") // true
 */
export function isUnspacedWord(word: string): boolean {
    return unspacedExpression.test(word);
}
