import { emojiExpression } from "../constants/emoji.constant.js";
import { splitIntoUnits } from "./units.util.js";

/** Class of one grapheme while words are being split. */
type GraphemeClassType =
    "upper" | "lower" | "otherLetter" | "digit" | "separator" | "other";

const wordPartExpression = /[^\p{P}\p{Z}\p{S}\p{Cc}\p{Cf}\s\uFE0E]/u;
const digitExpression = /^\p{Nd}+$/u;
const upperExpression = /\p{Lu}|\p{Lt}/u;
const lowerExpression = /\p{Ll}/u;
const letterExpression = /\p{L}/u;

/** Options that change where `splitIntoWords` places a boundary. */
export type WordSplitOptionsType = {
    /**
     * When `true`, a letter and a neighboring digit stay together, and a
     * separator between those runs is dropped. Two numbers that a separator
     * parts stay apart. A digit followed by an uppercase letter still starts
     * a word, so `version2Beta` stays `version2` and `Beta`.
     */
    mergeAmbiguousCharacters?: boolean;
    /**
     * When `true`, an apostrophe between two letters stays in the word
     * (`it's`), and so does one between a digit and a letter (`90's`). When
     * `false`, the word keeps its letters and drops the apostrophe (`its`).
     */
    keepApostrophes?: boolean;
    /**
     * When `true`, only separators end a word, so `iPhone` and `MP3` stay
     * whole.
     */
    keepCapitals?: boolean;
    /**
     * When `true`, neither a capital nor a digit starts a word inside a run of
     * letters, so `iPhone` stays whole. A run of letters with no case is still
     * its own word, as in `東京Tower`.
     */
    ignoreCapitals?: boolean;
    /**
     * When `true`, a digit and a neighboring letter stay in one word, as in
     * `2nd`, `1990s` and `3D`. A capital that starts a word after a digit
     * still splits it, so `version2Beta` is `version2` and `Beta`.
     */
    keepDigits?: boolean;
};

/**
 * Splits text into words for case conversion.
 *
 * Separators are Unicode punctuation, symbols, whitespace, and invisible format
 * characters. An apostrophe between two letters does not split a word (`it's`,
 * `O'Brien`), and with `keepApostrophes` neither does one between a digit and a
 * letter (`90's`). A lowercase letter followed by an uppercase letter starts a
 * word (`fooBar`). An uppercase run keeps together except the last capital that
 * starts a lowercase word (`XMLHttpRequest` is `XML`, `Http`, `Request`), and
 * two or more capitals with a lone `s` at the end of a word are one word
 * (`user`, `IDs`). Emoji are their own words; a symbol such as `©` or `™` is an
 * emoji only with U+FE0F after it. A run of letters with no case, including
 * CJK, is one word. A soft hyphen is dropped. The input is not changed.
 *
 * @example
 * splitIntoWords("fooBar") // ["foo", "Bar"]
 */
export function splitIntoWords(
    text: string,
    options: WordSplitOptionsType = {},
): string[] {
    // A soft hyphen only says where a word may break over two lines.
    const joined = text.replaceAll("\u00ad", "");

    const graphemes = splitIntoUnits(joined);
    const classes = graphemes.map((grapheme) => classifyGrapheme(grapheme));
    const mergeAmbiguousCharacters = options.mergeAmbiguousCharacters === true;
    const keepApostrophes = options.keepApostrophes === true;
    const words: string[] = [];
    let current = "";
    let currentClass: GraphemeClassType | undefined;
    let afterApostrophe = false;

    for (let index = 0; index < graphemes.length; index += 1) {
        const grapheme = graphemes[index] as string;
        const graphemeClass = classes[index] as GraphemeClassType;
        if (graphemeClass === "separator") {
            if (
                (isLetterClass(currentClass) ||
                    (keepApostrophes && currentClass === "digit")) &&
                isLetterClass(classes[index + 1]) &&
                isApostrophe(grapheme)
            ) {
                if (keepApostrophes) current += grapheme;
                afterApostrophe = true;
                continue;
            }

            let end = index + 1;
            while (classes[end] === "separator") end += 1;

            const nextClass = classes[end];
            const merges =
                mergeAmbiguousCharacters &&
                currentClass !== undefined &&
                isAlphanumericClass(nextClass) &&
                mergesAmbiguous({ previous: currentClass, next: nextClass });
            if (!merges && current.length > 0) {
                words.push(current);
                current = "";
                currentClass = undefined;
            }

            index = end - 1;
            continue;
        }

        if (graphemeClass === "other") {
            if (current.length > 0) {
                words.push(current);
                current = "";
                currentClass = undefined;
            }

            words.push(grapheme);
            continue;
        }

        if (
            currentClass !== undefined &&
            !afterApostrophe &&
            options.keepCapitals !== true &&
            shouldStartWord({
                previous: currentClass,
                next: graphemeClass,
                graphemes,
                classes,
                index,
                mergeAmbiguousCharacters,
                keepDigits: options.keepDigits === true,
                ignoreCapitals: options.ignoreCapitals === true,
            })
        ) {
            words.push(current);
            current = "";
        }

        current += grapheme;
        currentClass = graphemeClass;
        afterApostrophe = false;
    }

    if (current.length > 0) words.push(current);

    return words;
}

/** Classifies one grapheme for the word splitter. */
function classifyGrapheme(grapheme: string): GraphemeClassType {
    if (grapheme.length === 1) {
        const code = grapheme.charCodeAt(0);
        if (code <= 127) return classifyAscii(code);
    }

    if (emojiExpression.test(grapheme)) return "other";
    if (!wordPartExpression.test(grapheme)) return "separator";
    if (digitExpression.test(grapheme)) return "digit";
    if (!letterExpression.test(grapheme)) return "other";

    if (upperExpression.test(grapheme)) return "upper";
    if (lowerExpression.test(grapheme)) return "lower";

    return "otherLetter";
}

/** Whether `graphemeClass` is a letter of any case. */
function isLetterClass(graphemeClass: GraphemeClassType | undefined): boolean {
    return (
        graphemeClass === "upper" ||
        graphemeClass === "lower" ||
        graphemeClass === "otherLetter"
    );
}

/** Whether the grapheme is `'` or `’`. */
function isApostrophe(grapheme: string): boolean {
    return grapheme === "'" || grapheme === "\u2019";
}

/** Classifies one ASCII code unit. Every non-alphanumeric ASCII unit separates. */
function classifyAscii(code: number): GraphemeClassType {
    if (code >= 65 && code <= 90) return "upper";
    if (code >= 97 && code <= 122) return "lower";
    if (code >= 48 && code <= 57) return "digit";

    return "separator";
}

/** Whether `graphemeClass` is a letter or a digit. */
function isAlphanumericClass(
    graphemeClass: GraphemeClassType | undefined,
): graphemeClass is "upper" | "lower" | "otherLetter" | "digit" {
    return isLetterClass(graphemeClass) || graphemeClass === "digit";
}

/**
 * Whether a word starts before the grapheme at `index`.
 */
function shouldStartWord({
    previous,
    next,
    graphemes,
    classes,
    index,
    mergeAmbiguousCharacters,
    keepDigits,
    ignoreCapitals,
}: {
    previous: GraphemeClassType;
    next: GraphemeClassType;
    graphemes: readonly string[];
    classes: readonly GraphemeClassType[];
    index: number;
    mergeAmbiguousCharacters: boolean;
    keepDigits: boolean;
    ignoreCapitals: boolean;
}): boolean {
    if ((previous === "otherLetter") !== (next === "otherLetter")) return true;
    if (ignoreCapitals) return false;
    if (previous === "lower" && next === "upper") return true;
    if (previous === "upper" && next === "upper") {
        // A lone `s` that ends the word is a plural, as in `URLs`.
        const isPlural =
            graphemes[index + 1] === "s" && classes[index + 2] !== "lower";

        return classes[index + 1] === "lower" && !isPlural;
    }

    if ((previous === "digit") === (next === "digit")) return false;
    if (keepDigits) return next === "upper" && classes[index + 1] === "lower";
    if (!mergeAmbiguousCharacters) return true;

    return !mergesAmbiguous({ previous, next });
}

/**
 * Whether two alphanumeric classes merge when `mergeAmbiguousCharacters`
 * is set.
 *
 * Exactly one side must be a digit, so two plain words around a separator stay
 * two words, and so do two numbers. A digit followed by an uppercase letter
 * stays a boundary so a camel-case word such as `Beta` is not swallowed by the
 * digits before it.
 */
function mergesAmbiguous({
    previous,
    next,
}: {
    previous: GraphemeClassType;
    next: GraphemeClassType;
}): boolean {
    const previousIsDigit = previous === "digit";
    const nextIsDigit = next === "digit";
    if (previousIsDigit === nextIsDigit) return false;
    if (previousIsDigit && next === "upper") return false;

    return true;
}
