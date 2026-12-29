import {
    languageNgramTable,
    languageTags,
} from "../data/language-ngrams.data.js";
import { foldText } from "../utils/folding.util.js";
import { readTextArguments } from "../utils/arguments.util.js";
import type {
    DetectLanguageArgumentsType,
    DetectLanguageResultType,
} from "./detect-language.type.js";

/** Characters read from the start of the text. */
const maximumLength = 1000;

/** UTF-8 bytes of words read from the start of the text. */
const maximumBytes = 350;

/** UTF-8 bytes of letters a guess needs. */
const minimumBytes = 10;

/** Bytes of one word that are read. */
const maximumWordBytes = 70;

/** The lowest score, left out of the table to keep it small. */
const baseScore = 53;

/** Scripts that only one language of today is written in. */
const languageByScript: readonly (readonly [RegExp, string])[] = [
    [/\p{Script=Khmer}/u, "km"],
    [/\p{Script=Myanmar}/u, "my"],
    [/\p{Script=Sinhala}/u, "si"],
    [/\p{Script=Tibetan}/u, "bo"],
    [/\p{Script=Thaana}/u, "dv"],
];

/** Other tags of languages in the list, as browsers and older systems send. */
const languageAliases: ReadonlyMap<string, string> = /* @__PURE__ */ new Map([
    ["nb", "no"],
    ["nn", "no"],
    ["iw", "he"],
    ["fil", "tl"],
]);

let ngrams: Map<string, string> | undefined;

/**
 * Guesses the language of the text.
 *
 * The letter sequences of the text are compared with those of 60 languages. A
 * script that belongs to one more language, such as Khmer, names it when most
 * of the letters are in that script, so a brand name in Latin letters changes
 * nothing, or when the text matches none of the 60. The result is a BCP 47 tag
 * without a region and a confidence above 0 and at most 1. Only the first 1,000
 * characters are read, and `’` is read as `'`. The letter sequences are taken
 * from the first words only, up to the one that passes 350 UTF-8 bytes,
 * counting one byte between words: about 350 Latin letters and spaces. Text
 * with fewer than 10 UTF-8 bytes of letters, such as nine Latin or three
 * Chinese characters, and text in an unknown script return `undefined`, and so
 * does text that two languages match equally well, such as `"Hello world"`. A
 * sentence is usually enough; close languages, such as Danish and Norwegian,
 * need more. A language outside the list gives its nearest neighbor: Indonesian
 * gives `ms`, and Serbian in Latin letters gives `hr`. No input is mutated.
 *
 * @throws {@link RangeError} When `languages` has a language that cannot be
 * detected, such as `id`.
 * @example
 * detectLanguage("All human beings are born free and equal")?.language // "en"
 * detectLanguage("Todos los seres humanos nacen libres")?.language // "es"
 * detectLanguage("hi") // undefined
 * detectLanguage("Hello world") // undefined
 * detectLanguage({ text: "Hello world", languages: ["en", "fr"] })?.language // "en"
 * @see {@link removeStopWords} Drops stop words of a named language.
 */
export function detectLanguage(
    input: string | DetectLanguageArgumentsType,
): DetectLanguageResultType | undefined {
    const { text, languages } =
        readTextArguments<DetectLanguageArgumentsType>(input);
    const allowed = languages && readLanguages(languages);
    // A decomposed accent takes up to three characters before it is composed.
    const start = foldText(text.slice(0, maximumLength * 3)).slice(
        0,
        maximumLength,
    );
    const words = readByteWords(start);
    let size = 0;
    for (const word of words) size += word.length;
    if (size < minimumBytes) return undefined;

    // The few words in another script must not decide for the rest.
    const byScript = readScriptLanguage(start);
    const isAllowed =
        byScript !== undefined && (!allowed || allowed.has(byScript.language));
    if (isAllowed && byScript.isMain) {
        return { language: byScript.language, confidence: 1 };
    }

    const scores = scoreLanguages(listNgrams(words));
    let best = 0;
    let second = 0;
    let bestIndex = 0;
    for (const [index, score] of scores.entries()) {
        if (allowed && !allowed.has(languageTags[index]!)) continue;

        if (score > best) {
            second = best;
            best = score;
            bestIndex = index;
        } else if (score > second) second = score;
    }

    if (best === 0) {
        return isAllowed
            ? { language: byScript.language, confidence: 1 }
            : undefined;
    }

    // A tie says nothing about which of the two it is.
    if (best === second) return undefined;

    return {
        language: languageTags[bestIndex]!,
        confidence: (best - second) / best,
    };
}

/** The first subtag of each language, all of which can be detected. */
function readLanguages(languages: readonly string[]): Set<string> {
    const known = new Set([
        ...languageTags,
        ...languageByScript.map(([, language]) => language),
    ]);

    return new Set(
        languages.map((tag) => {
            const subtag = tag.split("-")[0]!.toLowerCase();
            const language = languageAliases.get(subtag) ?? subtag;
            if (known.has(language)) return language;

            throw new RangeError(
                `detectLanguage: languages must hold only ${[...known].join(", ")}, received "${tag}"`,
            );
        }),
    );
}

/**
 * Splits `text` into lower-case words, each as its UTF-8 bytes: an ASCII byte
 * is its own character and any other byte the character of its value plus
 * 128, as in the table. Reading stops after the word that passes
 * `maximumBytes`.
 */
function readByteWords(text: string): string[] {
    const encoder = new TextEncoder();
    const words: string[] = [];
    let size = 0;
    for (const word of splitLetters(text)) {
        let encoded = "";
        for (const byte of encoder.encode(word)) {
            encoded += String.fromCharCode(byte < 128 ? byte : byte + 128);
        }

        words.push(encoded);
        size += encoded.length + 1;
        if (size > maximumBytes) break;
    }

    return words;
}

/**
 * The language of a script in `text` that no language in the table uses, and
 * whether most of the letters are in that script.
 */
function readScriptLanguage(
    text: string,
): { language: string; isMain: boolean } | undefined {
    for (const [script, language] of languageByScript) {
        if (!script.test(text)) continue;

        const letters = text.match(/\p{L}/gu) ?? [];
        const inScript = letters.filter((letter) => script.test(letter));

        return { language, isMain: inScript.length * 2 > letters.length };
    }

    return undefined;
}

/** Runs of letters in lower case. An apostrophe before a letter stays. */
function splitLetters(text: string): string[] {
    return text
        .replace(/[^\p{L}]+(?<!['`])/gu, " ")
        .trim()
        .toLowerCase()
        .split(" ")
        .filter((word) => word !== "");
}

/** The distinct sequences of `words`: four bytes, every third byte. */
function listNgrams(words: string[]): Set<string> {
    const found = new Set<string>();
    for (const word of words) {
        const length = Math.min(word.length, maximumWordBytes);
        let start = 0;
        for (; start + 4 < length; start += 3) {
            const ngram = word.slice(start, start + 4);
            found.add(start === 0 ? ` ${ngram}` : ngram);
        }

        const last = word.slice(Math.max(0, length - 4));
        found.add(start === 0 ? ` ${last} ` : `${last} `);
    }

    return found;
}

/** The summed score of each language in `languageTags`. */
function scoreLanguages(found: Set<string>): number[] {
    const table = readNgrams();
    const scores = languageTags.map(() => 0);
    for (const ngram of found) {
        const pairs = table.get(ngram) ?? "";
        for (let index = 0; index < pairs.length; index += 2) {
            const language = pairs.charCodeAt(index) - 48;
            const score = pairs.charCodeAt(index + 1) - 256;
            scores[language]! += score + baseScore;
        }
    }

    return scores;
}

/** The packed scores by sequence, built on the first call. */
function readNgrams(): Map<string, string> {
    if (ngrams !== undefined) return ngrams;

    ngrams = new Map();
    for (const line of languageNgramTable.split("\n")) {
        const tab = line.indexOf("\t");
        ngrams.set(line.slice(0, tab), line.slice(tab + 1));
    }

    return ngrams;
}
