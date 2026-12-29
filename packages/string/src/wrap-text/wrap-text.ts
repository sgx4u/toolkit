import { toCount } from "../utils/count.util.js";
import {
    measureDisplayWidth,
    splitDisplayPieces,
} from "../utils/display-width.util.js";
import { splitAnsiParts } from "../utils/ansi.util.js";
import type { AnsiPartType } from "../utils/ansi.util.js";
import { splitLineTexts } from "../utils/lines.util.js";
import { isBreakingSpace } from "../utils/whitespace.util.js";
import type { WrapTextArgumentsType } from "./wrap-text.type.js";

/**
 * Runs of whitespace, without the no-break spaces. The group keeps them in
 * a split.
 */
const breakExpression = /([^\S\u00a0\u2007\u202f]+)/u;

/**
 * Wraps text onto lines of at most `maximumWidth` display columns.
 *
 * The call takes one arguments object, because `maximumWidth` is required.
 * Breaks happen on whitespace, but not on a no-break space. Whitespace at the
 * start of a line of `text` is kept when the first word fits beside it and
 * dropped otherwise; use `indent` to indent every line. A grapheme wider than
 * `maximumWidth` sits on its own line. `indent` is prefixed to every line. When
 * it takes the whole width, each line still gets one column of text. ANSI
 * escapes have no width and are never split. A tab has no width either, as in
 * `getDisplayWidth`, so replace tabs with spaces first. `NaN` and a negative
 * `maximumWidth` are `0`. Nothing throws and no input is mutated.
 *
 * @example
 * wrapText({ text: "hello world", maximumWidth: 8 }) // "hello\nworld"
 * wrapText({ text: "hi", maximumWidth: 10 }) // "hi"
 * @see {@link unwrapText} Joins wrapped lines back into paragraphs.
 * @see {@link indent} Prefixes every non-empty line.
 * @see {@link stripAnsi} Removes the escape sequences this function keeps.
 */
export function wrapText(input: WrapTextArgumentsType): string {
    const {
        text,
        maximumWidth,
        breakLongWords = true,
        newline = "\n",
        indent = "",
    } = input;
    const indentWidth = measureDisplayWidth(indent);
    const budget = Math.max(1, toCount(maximumWidth) - indentWidth);
    const lines = splitLineTexts(text).flatMap((paragraph) =>
        wrapParagraph({
            paragraph,
            budget,
            breakLongWords,
        }),
    );

    return lines.map((line) => indent + line).join(newline);
}

/** Wraps one paragraph, keeping the whitespace between words that fit. */
function wrapParagraph({
    paragraph,
    budget,
    breakLongWords,
}: {
    paragraph: string;
    budget: number;
    breakLongWords: boolean;
}): string[] {
    const lines: string[] = [];
    let current = "";
    let currentWidth = 0;

    for (const word of splitWords(paragraph)) {
        const wordWidth = measureDisplayWidth(word);
        if (current.length > 0 && currentWidth + wordWidth > budget) {
            const line = withoutTrailingBreaks(current);
            if (hasVisibleText(line)) lines.push(line);
            current = hasVisibleText(line) ? "" : line;
            currentWidth = 0;
            if (isBreakingSpace(word)) {
                current += readEscapes(word);
                continue;
            }
        }

        const mustBreakWord =
            wordWidth > budget && breakLongWords && !isBreakingSpace(word);

        if (!mustBreakWord) {
            current += word;
            currentWidth += wordWidth;
            continue;
        }

        for (const part of splitDisplayPieces(word)) {
            if (
                part.width > 0 &&
                currentWidth > 0 &&
                currentWidth + part.width > budget
            ) {
                lines.push(current);
                current = "";
                currentWidth = 0;
            }

            current += part.text;
            currentWidth += part.width;
        }
    }

    const lastLine = withoutTrailingBreaks(current);
    if (hasVisibleText(lastLine) || lines.length === 0) {
        lines.push(lastLine);
    } else {
        lines[lines.length - 1] += lastLine;
    }

    return lines;
}

/**
 * Splits `paragraph` into words and whitespace runs. An escape sequence is
 * never split, never counts as whitespace, and stays with the word next to
 * it.
 */
function splitWords(paragraph: string): string[] {
    const words: string[] = [];
    let afterEscape = false;
    // Kept apart, because reading a string while it grows copies all of it.
    let isLastBreak = false;
    for (const part of splitAnsiParts(paragraph)) {
        if (part.isEscape) {
            const last = words.length - 1;
            if (last >= 0) {
                words[last] += part.text;
            } else {
                words.push(part.text);
            }

            afterEscape = true;
            continue;
        }

        for (const word of part.text.split(breakExpression)) {
            if (word.length === 0) continue;

            const last = words.length - 1;
            if (
                afterEscape &&
                last >= 0 &&
                isBreakingSpace(word) === isLastBreak
            ) {
                words[last] += word;
            } else {
                words.push(word);
                isLastBreak = isBreakingSpace(word);
            }

            afterEscape = false;
        }
    }

    return words;
}

/**
 * `line` without the whitespace a line may break on at its end. An escape
 * at the end stays.
 */
function withoutTrailingBreaks(line: string): string {
    const parts = splitAnsiParts(line);
    let trailingEscapes = "";
    while (parts.length > 0) {
        const part = parts[parts.length - 1] as AnsiPartType;
        if (part.isEscape) {
            trailingEscapes = part.text + trailingEscapes;
            parts.pop();
            continue;
        }

        let end = part.text.length;
        while (isBreakingSpace(part.text.charAt(end - 1))) end -= 1;
        if (end > 0) {
            parts[parts.length - 1] = {
                text: part.text.slice(0, end),
                isEscape: false,
            };
            break;
        }

        parts.pop();
    }

    return parts.map((part) => part.text).join("") + trailingEscapes;
}

/** Whether `line` has anything but escape sequences. */
function hasVisibleText(line: string): boolean {
    return splitAnsiParts(line).some((part) => !part.isEscape);
}

/** Only the escape sequences of `text`, in order. */
function readEscapes(text: string): string {
    return splitAnsiParts(text)
        .filter((part) => part.isEscape)
        .map((part) => part.text)
        .join("");
}
