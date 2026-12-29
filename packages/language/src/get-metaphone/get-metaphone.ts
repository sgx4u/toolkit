import { readPhoneticLetters } from "../utils/phonetic.util.js";

/**
 * Returns the original Metaphone code of an English word.
 *
 * The rules follow Lawrence Philips' 1990 published summary. Adjacent duplicate
 * letters are dropped, except `C`; a doubled `G` is read as `GG` first, so it
 * is `K`. A leading `KN`, `GN`, `PN`, `AE`, or `WR` drops the first letter. `B`
 * is dropped after a final `M`. `C` becomes `X` before `IA` or `H`, except
 * `SCH`, which becomes `K`. Otherwise `C` is dropped in `SCI`, `SCE` and `SCY`,
 * becomes `S` before `I`, `E`, or `Y`, and `K` in other cases. `D` becomes `J`
 * before `GE`, `GY`, or `GI`, and `T` otherwise. `G` is dropped before `H` when
 * that `H` is not at the end and is not before a vowel, before a final `N`, and
 * before a final `NED`. `G` becomes `J` before `I`, `E`, or `Y` unless the pair
 * is `GG`, and `K` otherwise. `H` is dropped after `C`, `G`, `P`, `S` or `T`,
 * and after a vowel when it is not before a vowel. `CK` becomes `K`, `PH`
 * becomes `F`, `Q` becomes `K`, and `V` becomes `F`. `S` becomes `X` before
 * `H`, `IO`, or `IA`. `T` becomes `X` before `IA` or `IO`, `TH` becomes `0`,
 * and `T` is dropped before `CH`. A leading `WH` becomes `W`. `W` and `Y` are
 * dropped when they are not before a vowel. A leading `X` becomes `S`; any
 * other `X` becomes `KS`. `Z` becomes `S`. Vowels are dropped except at the
 * start. Accents are removed first. Other characters that are not ASCII letters
 * are ignored. Text with nothing to encode returns `undefined`. Nothing throws
 * and the input is not mutated.
 *
 * @example
 * getMetaphone("Smith") // "SM0"
 * getMetaphone("Robert") // "RBRT"
 * getMetaphone("Knight") // "NT"
 * getMetaphone("science") // "SNS"
 * getMetaphone("") // undefined
 * @see {@link getSoundex} Encodes an English name as a four-character code.
 * @see {@link getDoubleMetaphone} Returns two codes, for a second pronunciation.
 * @see {@link soundsAlike} Reports whether two words share a phonetic code.
 */
export function getMetaphone(text: string): string | undefined {
    const letters = readPhoneticLetters(text)
        // `CC` and `GG` stay, because their rules read the pair.
        .replace(/([^CG])\1+/gu, "$1")
        .replace(/^(?:[GKP](?=N)|A(?=E)|W(?=R))/u, "");

    let code = "";
    let index = 0;
    while (index < letters.length) {
        const step = encodeLetter(letters, index);
        code += step.text;
        index += step.advance;
    }

    return code === "" ? undefined : code;
}

/** How one letter contributes to the code. */
type StepType = {
    /** Text to append. It is empty when the letter is dropped. */
    text: string;
    /** How many source letters this step consumes. */
    advance: number;
};

/** Encodes the letter at `index`. */
function encodeLetter(letters: string, index: number): StepType {
    const letter = letters.charAt(index);
    const previous = letters.charAt(index - 1);
    const next = letters.charAt(index + 1);
    switch (letter) {
        case "A":
        case "E":
        case "I":
        case "O":
        case "U":
            return step(index === 0 ? letter : "");
        case "B":
            return step(next === "" && previous === "M" ? "" : "B");
        case "C":
            return encodeC(letters, index);
        case "D":
            return /^G[EIY]/u.test(letters.slice(index + 1, index + 3))
                ? step("J", 2)
                : step("T");
        case "G":
            return encodeG(letters, index);
        case "H": {
            const isSilent =
                (previous !== "" && "CGPST".includes(previous)) ||
                (isVowel(previous) && !isVowel(next));

            return step(isSilent ? "" : "H");
        }
        case "P":
            return next === "H" ? step("F", 2) : step("P");
        case "Q":
            return step("K");
        case "S":
            if (next === "H") return step("X", 2);

            return step(isBeforeIaOrIo(letters, index) ? "X" : "S");
        case "T":
            if (next === "H") return step("0", 2);
            if (letters.startsWith("CH", index + 1)) return step("");

            return step(isBeforeIaOrIo(letters, index) ? "X" : "T");
        case "V":
            return step("F");
        case "W":
            if (index === 0 && next === "H") return step("W", 2);

            return step(isVowel(next) ? "W" : "");
        case "X":
            return step(index === 0 ? "S" : "KS");
        case "Y":
            return step(isVowel(next) ? "Y" : "");
        case "Z":
            return step("S");
        default:
            return step(letter);
    }
}

/** Encodes `C`. */
function encodeC(letters: string, index: number): StepType {
    const isAfterS = letters.charAt(index - 1) === "S";
    const next = letters.charAt(index + 1);
    if (next === "K") return step("K", 2);
    if (next === "H") return step(isAfterS ? "K" : "X", 2);
    if (letters.startsWith("IA", index + 1)) return step("X");
    // The `S` before it already gives the sound, as in `scene`.
    if (next !== "" && "EIY".includes(next)) return step(isAfterS ? "" : "S");

    return step("K");
}

/** Encodes `G`. */
function encodeG(letters: string, index: number): StepType {
    // The first `G` of a pair gives its sound.
    if (letters.charAt(index - 1) === "G") return step("");

    const rest = letters.slice(index + 1, index + 5);
    const isSilent = /^(?:H[^AEIOU]|N$|NED$)/u.test(rest);

    return step(isSilent ? "" : /^[EIY]/u.test(rest) ? "J" : "K");
}

/** Whether `letter` is a vowel. The empty text past an end is not one. */
function isVowel(letter: string): boolean {
    return letter !== "" && "AEIOU".includes(letter);
}

/** Whether `IA` or `IO` follows the letter at `index`. */
function isBeforeIaOrIo(letters: string, index: number): boolean {
    return (
        letters.startsWith("IA", index + 1) ||
        letters.startsWith("IO", index + 1)
    );
}

/** Builds one encoding step. */
function step(text: string, advance: number = 1): StepType {
    return { text, advance };
}
