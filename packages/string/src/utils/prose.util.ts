import { sentenceAbbreviations } from "../data/sentence-abbreviations.data.js";
import type { SentenceAbbreviationsType } from "../data/sentence-abbreviations.data.js";
import { getSegmenter } from "./segmenter.util.js";

// The word before the last period of a segment that goes on in the same line.
const lastWordExpression =
    /(?:^|[\s([{"'“‘«])([\p{L}\p{M}]+(?:\.[\p{L}\p{M}]+)*)\.[^\S\n\r\u2028\u2029]*$/u;
// Brackets and opening quotes written against the text that follows them.
const trailingOpenersExpression = /[\p{Ps}\p{Pi}]+$/u;
// Closing marks that open a segment, before a space, a bracket, a comma or the
// end. A mark written against a word opens it, as `»Ja` does in German.
const leadingClosersExpression =
    /^(?:[\p{Pe}»›”’"']+(?=$|[\s\p{Ps}\p{Pd},;:])[^\S\n\r\u0085\u2028\u2029]*)+/u;
const lineEndExpression =
    /[\n\r\u0085\u2028\u2029][^\S\n\r\u0085\u2028\u2029]*$/u;
const firstWordExpression = /^[\p{L}\p{M}\p{Nd}]+/u;
// One capital other than `I`, or short letters with periods between them.
const initialsExpression = /^(?:(?!I$)\p{Lu}|\p{L}{1,2}(?:\.\p{L}{1,2})+)$/u;

/**
 * Splits text into sentences with `Intl.Segmenter` and trims each one.
 *
 * Empty segments are dropped. Without a locale the segmenter uses `"en"`.
 *
 * @example
 * splitSentenceTexts("Hello. World.") // ["Hello.", "World."]
 */
export function splitSentenceTexts(
    text: string,
    locale: string[] | undefined,
): string[] {
    const sentences: string[] = [];
    for (const segment of splitSentenceSegments(text, locale)) {
        const trimmed = segment.trim();
        if (trimmed.length > 0) sentences.push(trimmed);
    }

    return sentences;
}

/**
 * Splits text into sentences that join back to the text.
 *
 * A break of the segmenter right after an abbreviation, such as `Dr.`, an
 * initial or `U.S.`, is taken back. It stays when a line ends there, and,
 * for all but titles, when a word that often opens a sentence follows.
 * An opening bracket or quote that ends a segment moves to the next one, and
 * a closing one that starts a segment of the same line, also after a space,
 * moves to the one before.
 *
 * @example
 * splitSentenceSegments("Dr. Ada came. Hi.", undefined) // ["Dr. Ada came. ", "Hi."]
 */
export function splitSentenceSegments(
    text: string,
    locale: string[] | undefined,
): string[] {
    const language = (locale?.[0] ?? "en").split("-", 1)[0]!.toLowerCase();
    const abbreviations = sentenceAbbreviations[language];
    const sentences: string[] = [];
    let previous: string | undefined;
    let current = "";
    for (const { segment } of getSegmenter("sentence", locale).segment(text)) {
        let rest = segment;
        if (previous !== undefined) {
            const closers = lineEndExpression.test(previous.slice(-8))
                ? ""
                : (leadingClosersExpression.exec(segment)?.[0] ?? "");
            current += closers;
            rest = segment.slice(closers.length);
            if (
                rest.length > 0 &&
                !isBrokenByAbbreviation(previous, rest, abbreviations)
            ) {
                const end = current.length - countTrailingOpeners(current);
                if (end > 0) sentences.push(current.slice(0, end));
                current = current.slice(end);
            }
        }

        current += rest;
        previous = segment;
    }

    if (current.length > 0) sentences.push(current);

    return sentences;
}

/** Whether the break between `before` and `after` is inside a sentence. */
function isBrokenByAbbreviation(
    before: string,
    after: string,
    abbreviations: SentenceAbbreviationsType | undefined,
): boolean {
    const word = lastWordExpression.exec(before.slice(-24))?.[1];
    if (word === undefined) return false;
    if (abbreviations?.titles.includes(word) === true) return true;

    const next = firstWordExpression.exec(after.slice(0, 24))?.[0] ?? "";
    if (abbreviations?.beforeNumbers.includes(word) === true) {
        if (/^\p{Nd}/u.test(next)) return true;
    }
    if (abbreviations?.openers.includes(next) === true) return false;

    return (
        initialsExpression.test(word) ||
        abbreviations?.others.includes(word) === true
    );
}

/** The length of the opening marks that end a sentence but belong to the next. */
function countTrailingOpeners(sentence: string): number {
    // Only the end is read, which keeps the time linear.
    const run = trailingOpenersExpression.exec(sentence.slice(-8))?.[0] ?? "";
    // German and Czech close `„` with `“`, and `‚` with `‘`.
    const closesEarlier = /^[“‘]/u.test(run) && /[„‚]/u.test(sentence);

    return closesEarlier ? run.length - 1 : run.length;
}

/**
 * Counts the words of prose with `Intl.Segmenter`.
 *
 * A word is a segment the segmenter marks as word-like, so `don't`,
 * `iPhone`, `3.5`, and `1,000` are one word each, punctuation and emoji
 * are not words, and Chinese, Japanese, and Thai text is split by the
 * segmenter's dictionary.
 *
 * @example
 * countProseWords("foo bar") // 2
 */
export function countProseWords(
    text: string,
    locale: string[] | undefined,
): number {
    let count = 0;
    for (const segment of getSegmenter("word", locale).segment(text)) {
        if (segment.isWordLike === true) count += 1;
    }

    return count;
}
