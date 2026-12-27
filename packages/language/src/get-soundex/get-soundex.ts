import { readPhoneticLetters } from "../utils/phonetic.util.js";

const soundexDigits: Readonly<Record<string, string>> = {
    B: "1",
    F: "1",
    P: "1",
    V: "1",
    C: "2",
    G: "2",
    J: "2",
    K: "2",
    Q: "2",
    S: "2",
    X: "2",
    Z: "2",
    D: "3",
    T: "3",
    L: "4",
    M: "5",
    N: "5",
    R: "6",
};

/**
 * Returns the American Soundex code of an English name.
 *
 * The code is four characters: the first letter, then digits, padded with
 * zeros. `Robert` and `Rupert` are `R163`. `Ashcraft` is `A261`. Adjacent
 * letters with the same code collapse. `H` and `W` do not separate those
 * letters. Vowels and `Y` do. Accents are removed first. Characters that
 * are still not ASCII letters are ignored, so a string of digits has
 * nothing to encode and returns `undefined`. Nothing throws and the input
 * is not mutated.
 *
 * @example
 * getSoundex("Robert") // "R163"
 * getSoundex("Rupert") // "R163"
 * getSoundex("Ashcraft") // "A261"
 * getSoundex("123") // undefined
 * @see {@link getMetaphone} Encodes an English word by its consonant sounds.
 * @see {@link getDoubleMetaphone} Returns two codes, for a second pronunciation.
 * @see {@link soundsAlike} Reports whether two words share a phonetic code.
 * @see {@link stemWord} Returns the English Porter2 stem of a word.
 */
export function getSoundex(text: string): string | undefined {
    const letters = readPhoneticLetters(text);
    if (letters === "") return undefined;

    let code = letters.charAt(0);
    let previousDigit = soundexDigits[code];
    for (const letter of letters.slice(1)) {
        if (code.length === 4) break;
        // `H` and `W` leave the digit before them in place.
        if (letter === "H" || letter === "W") continue;

        const digit = soundexDigits[letter];
        if (digit !== undefined && digit !== previousDigit) code += digit;
        previousDigit = digit;
    }

    return code.padEnd(4, "0");
}
