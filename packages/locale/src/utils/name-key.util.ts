import { removeAccents } from "./remove-accents.util.js";

/** The letters that NFKD does not take apart, with their plain spelling. */
const plainLetters: Readonly<Record<string, string>> = {
    ı: "i",
    ł: "l",
    đ: "d",
    ø: "o",
    æ: "ae",
    œ: "oe",
    ð: "d",
    þ: "th",
    ħ: "h",
    ß: "ss",
};

/** The marks written as an apostrophe. */
const apostrophes = /['’‘ʼʻ]/g;

/**
 * The keys of a name: one with its apostrophes left out and one with them read
 * as a space, so "Cote dIvoire" and "Cote d Ivoire" both meet "Côte d’Ivoire".
 * Two spellings are of one name when they share a key. A name without an
 * apostrophe has one key.
 */
export function toNameKeys(name: string): string[] {
    const joined = toNameKey(name.replace(apostrophes, ""));
    const spaced = toNameKey(name.replace(apostrophes, " "));

    return joined === spaced ? [joined] : [joined, spaced];
}

/**
 * The form two spellings of a name share: without case, accents and
 * punctuation, with `&` read as "and", every "the" dropped, as ISO 3166 writes
 * "Gambia (the)", and "St" read as "Saint". Letters such as `ł` and `ø` read as
 * their plain letters, and dotted initials such as "U.K." or "U. K." as one
 * word.
 */
function toNameKey(name: string): string {
    return removeAccents(name)
        .replace(/(?<!\p{L})(\p{L})\.\s*(?=\p{L}(?!\p{L}))/gu, "$1")
        .toLowerCase()
        .replace(/[ıłđøæœðþħß]/g, (letter) => plainLetters[letter] ?? letter)
        .replaceAll("&", " and ")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .replace(/(^| )the(?= |$)/g, "")
        .trim()
        .replace(/(^| )st(?= )/g, "$1saint");
}
