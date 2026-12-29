import {
    apaSmallWords,
    chicagoSmallWords,
} from "../data/title-case-small-words.data.js";
import type { CaseNameType } from "../types/case-name.type.js";
import type { TitleCaseStyleType } from "../types/title-case-style.type.js";
import {
    capitalizeFirst,
    toLowerCaseIn,
    toUpperCaseIn,
} from "./locale.util.js";

const upperLetterExpression = /\p{Lu}|\p{Lt}/u;
const lowerLetterExpression = /\p{Ll}/u;
const digitsExpression = /^\p{Nd}+$/u;
const leadingDigitsExpression = /^\p{Nd}+/u;

/** How a case pattern writes each word and what it puts between words. */
type CasePatternType = {
    /** Separator between words. An empty string concatenates them. */
    separator: string;
    /** Casing applied to every word before the first-word exception. */
    wordCase: "lower" | "capital" | "upper";
    /**
     * Casing of the first word when it differs from the rest. Digits have no
     * case, so words of digits alone before it do not count.
     */
    firstWordCase?: "lower";
    /** Whether the capital of a word comes after the digits it starts with. */
    skipsLeadingDigits?: boolean;
};

const casePatterns: Record<
    Exclude<CaseNameType, "title" | "sentence" | "lower" | "upper">,
    CasePatternType
> = {
    camel: { separator: "", wordCase: "capital", firstWordCase: "lower" },
    pascal: { separator: "", wordCase: "capital", skipsLeadingDigits: true },
    snake: { separator: "_", wordCase: "lower" },
    kebab: { separator: "-", wordCase: "lower" },
    constant: { separator: "_", wordCase: "upper" },
    dot: { separator: ".", wordCase: "lower" },
    path: { separator: "/", wordCase: "lower" },
    train: { separator: "-", wordCase: "capital" },
    "pascal-snake": { separator: "_", wordCase: "capital" },
    capital: { separator: " ", wordCase: "capital" },
    "no-case": { separator: " ", wordCase: "lower" },
};

/**
 * Joins words in a programming or prose case that is not title or sentence.
 *
 * `keepConsecutiveUppercase` only changes camel, pascal, train, and
 * pascal-snake. The other patterns lowercase or uppercase every letter,
 * so an acronym cannot stay mixed. The input words are not changed.
 */
export function joinCaseWords({
    words,
    caseName,
    locale,
    keepConsecutiveUppercase,
    keepCapitals = false,
}: {
    words: readonly string[];
    caseName: Exclude<CaseNameType, "title" | "sentence" | "lower" | "upper">;
    locale: string[] | undefined;
    keepConsecutiveUppercase: boolean;
    keepCapitals?: boolean;
}): string {
    const pattern = casePatterns[caseName];
    const firstIndex = words.findIndex((word) => !digitsExpression.test(word));

    return words
        .map((word, index) => {
            if (keepCapitals && hasInnerCapital(word)) return word;

            const wordCase =
                (index === firstIndex ? pattern.firstWordCase : undefined) ??
                pattern.wordCase;
            const digits = pattern.skipsLeadingDigits
                ? (leadingDigitsExpression.exec(word)?.[0] ?? "")
                : "";
            const written = writeWord({
                word: word.slice(digits.length),
                wordCase,
                locale,
                preserveAcronym: keepConsecutiveUppercase,
            });

            return digits + written;
        })
        .join(pattern.separator);
}

/**
 * Joins words as a sentence: first grapheme upper, the rest lower, spaces
 * between words.
 */
export function joinSentenceCase({
    words,
    locale,
}: {
    words: readonly string[];
    locale: string[] | undefined;
}): string {
    const lower = words.map((word) => toLowerCaseIn(word, locale)).join(" ");

    return capitalizeFirst(lower, locale);
}

/**
 * Writes each word as title case does.
 *
 * Small words stay lowercase unless they are the first or last word.
 * Comparison uses the locale. The caller can replace the list.
 */
export function writeTitleWords({
    words,
    locale,
    style,
    smallWords,
    keepCapitals = false,
}: {
    words: readonly string[];
    locale: string[] | undefined;
    style: TitleCaseStyleType;
    smallWords: readonly string[] | undefined;
    keepCapitals?: boolean;
}): string[] {
    const list = smallWords ?? smallWordsForStyle(style);
    const smallWordSet = new Set(
        list.map((word) => toLowerCaseIn(word, locale)),
    );

    return words.map((word, index) => {
        if (keepCapitals && hasInnerCapital(word)) return word;

        const lower = toLowerCaseIn(word, locale);
        const isEdge = index === 0 || index === words.length - 1;
        if (!isEdge && smallWordSet.has(lower)) return lower;

        return writeWord({
            word,
            wordCase: "capital",
            locale,
            preserveAcronym: false,
        });
    });
}

/** Whether `word` has a capital after its first character. */
function hasInnerCapital(word: string): boolean {
    return upperLetterExpression.test(
        word.slice(String.fromCodePoint(word.codePointAt(0) ?? 0).length),
    );
}

/**
 * Writes one word in `wordCase`. When `preserveAcronym` is true, an acronym
 * that would be capitalized stays uppercase.
 */
function writeWord({
    word,
    wordCase,
    locale,
    preserveAcronym,
}: {
    word: string;
    wordCase: "lower" | "capital" | "upper";
    locale: string[] | undefined;
    preserveAcronym: boolean;
}): string {
    const lower = toLowerCaseIn(word, locale);
    if (wordCase === "lower") return lower;
    if (wordCase === "upper") return toUpperCaseIn(lower, locale);

    if (preserveAcronym && isAcronym(word)) {
        return toUpperCaseIn(word, locale);
    }
    // A plural keeps its acronym and its small `s`, as in `IDs`.
    if (preserveAcronym && word.endsWith("s") && isAcronym(word.slice(0, -1))) {
        return `${toUpperCaseIn(word.slice(0, -1), locale)}s`;
    }

    return capitalizeFirst(lower, locale);
}

/** Small words for a title-case style. */
function smallWordsForStyle(style: TitleCaseStyleType): readonly string[] {
    if (style === "apa") return apaSmallWords;
    if (style === "chicago") return chicagoSmallWords;

    return [];
}

/**
 * Whether `word` is an acronym that can stay in uppercase.
 *
 * An acronym has at least two uppercase letters and no lowercase letter.
 * `ID` and `XML` qualify. `Http` does not.
 */
function isAcronym(word: string): boolean {
    let uppercaseCount = 0;
    for (const character of word) {
        if (lowerLetterExpression.test(character)) return false;
        if (upperLetterExpression.test(character)) {
            uppercaseCount += 1;
        }
    }

    return uppercaseCount >= 2;
}
