import {
    germanTransliteration,
    transliterationByCharacter,
} from "../data/transliteration.data.js";
import { dropDiacritics } from "./slug.util.js";
import { limitMarkRuns } from "./normalize.util.js";

/**
 * Maps text to Latin letters with an already-read locale.
 *
 * Latin, Greek, Cyrillic, Arabic, Hebrew, and Devanagari are mapped. A German
 * locale maps `ä` to `ae`, `ö` to `oe`, `ü` to `ue`, and `ß` to `ss` before
 * that table. A Devanagari consonant without a vowel sign gets its `a` where
 * Hindi speaks it. A capital in a word of capitals gives capitals, so `ЩУКА` is
 * `SHCHUKA`. Other diacritics are dropped, and so is a zero-width joiner
 * between two Latin letters. Unmapped characters stay in place. The result is
 * in NFC.
 *
 * @example
 * transliterateText("Äpfel", ["de"]) // "Aepfel"
 */
export function transliterateText(
    text: string,
    locale: string[] | undefined,
): string {
    const german = usesGerman(locale);
    let mapped = "";
    // A Devanagari nukta stays with its letter, so the pair is mapped as one.
    const characters =
        respellDevanagari(limitMarkRuns(text).normalize("NFC")).match(
            /[\s\S]\u093C?/gu,
        ) ?? [];
    const vowelAfter = findInherentVowels(characters);
    for (const [index, character] of characters.entries()) {
        const latin = mapCharacter(character, german);
        mapped += isInCapitals(characters, index) ? latin.toUpperCase() : latin;
        if (vowelAfter[index]) mapped += "a";
    }

    // A joiner shapes the letters of the source script. Between Latin letters
    // it would only be an invisible character.
    return dropDiacritics(mapped).replace(
        /(?<=[A-Za-z])[\u200C\u200D]+(?=[A-Za-z])/gu,
        "",
    );
}

/** Whether `locale` asks for German orthography. */
function usesGerman(locale: string[] | undefined): boolean {
    return (locale ?? []).some((tag) => new Intl.Locale(tag).language === "de");
}

/**
 * Rewrites the Devanagari spellings whose Latin form is not letter by letter:
 * a nasal dot before a labial is `m`, before `ह` it makes `gh` (`सिंह` is
 * `singh`), and `ज्ञ` is `gy`.
 */
function respellDevanagari(text: string): string {
    return text
        .replace(/[\u0901\u0902](?=[\u092A-\u092E])/gu, "\u092E\u094D")
        .replaceAll("\u0902\u0939", "\u0902\u0918")
        .replaceAll("\u091C\u094D\u091E", "\u0917\u094D\u092F");
}

/**
 * For each character, whether it is a consonant spoken with an `a` that
 * Devanagari does not write. No vowel sign or virama follows such a consonant.
 * Hindi drops the vowel at the end of a word, except in `य`, `र`, `ण` or `व`
 * after a virama, and between a vowel and a consonant that has one, as in
 * `नागपुर` (`nagpur`). The text is read from its end, because each drop depends
 * on the vowel of the next consonant.
 */
function findInherentVowels(characters: readonly string[]): boolean[] {
    const consonant = /^[\u0915-\u0939]\u093C?$/u;
    const vowelSign = /^[\u093E-\u094C\u0962\u0963]/u;
    const vowelOrConsonant =
        /^(?:[\u0904-\u0939\u0960\u0961\u0972]|[\u093E-\u094C\u0962\u0963])/u;
    // Every letter and the signs U+0900 to U+0903 go on with the word.
    const goesOn = /^[\u0900-\u0939\u0960\u0961\u0972]/u;
    const sign = /^[\u0900-\u0963\u0971-\u097F]/u;

    const vowels = new Array<boolean>(characters.length).fill(false);
    for (let index = characters.length - 1; index >= 0; index -= 1) {
        const current = characters[index]!;
        if (!consonant.test(current)) continue;

        const next = characters[index + 1] ?? "";
        const previous = characters[index - 1] ?? "";
        if (!goesOn.test(next)) {
            vowels[index] =
                !sign.test(next) &&
                previous === "\u094D" &&
                /^[\u092F\u0930\u0923\u0935]$/u.test(current);
            continue;
        }

        const isDropped =
            vowelOrConsonant.test(previous) &&
            consonant.test(next) &&
            (vowelSign.test(characters[index + 2] ?? "") || vowels[index + 1]!);
        vowels[index] = !isDropped;
    }

    return vowels;
}

/**
 * Maps one character.
 *
 * German overrides win. The script map is next. A character that neither
 * lists is decomposed, and its parts are mapped.
 */
function mapCharacter(character: string, german: boolean): string {
    if (german) {
        const special = germanTransliteration[character];
        if (special !== undefined) return special;
    }

    const direct = transliterationByCharacter[character];
    if (direct !== undefined) return direct;

    let mapped = "";
    for (const piece of character.normalize("NFD")) {
        mapped += transliterationByCharacter[piece] ?? piece;
    }

    return mapped;
}

/**
 * Whether the capital at `index` stands in a word written in capitals, so
 * that all letters of its Latin spelling are capitals: the next character is
 * a capital, or the previous one is and no letter follows.
 */
function isInCapitals(characters: readonly string[], index: number): boolean {
    const capital = /^\p{Lu}/u;
    if (!capital.test(characters[index]!)) return false;

    const next = characters[index + 1] ?? "";
    if (capital.test(next)) return true;

    return !/^\p{L}/u.test(next) && capital.test(characters[index - 1] ?? "");
}
