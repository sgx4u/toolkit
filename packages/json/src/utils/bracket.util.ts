import { maximumDepth } from "../constants/depth.constant.js";
import { readAside } from "./aside.util.js";
import {
    closerOf,
    countOpenBrackets,
    createReader,
    finishReader,
    readText,
} from "./json-reader.util.js";
import type { JsonReaderType } from "./json-reader.util.js";
import { createSkip, skipValue } from "./skip-value.util.js";

/** One reading from a `{` or `[`. */
export type BracketReadType = {
    reader: JsonReaderType;
    /** Where the bracket is, and where the reading stopped. */
    start: number;
    end: number;
    /** Where the value ends, which for a broken value of JSON is past `end`. */
    valueEnd: number;
    /** Whether the text ended inside what is a quote of the prose. */
    isProse: boolean;
};

/** A half-open interval of prose, such as `[0, 1)` or `[0, n)`. */
const interval = /\[\s*[^\s,:()[\]{}"']+\s*,\s*[^\s,:()[\]{}"']+\s*\)/y;

/**
 * What goes on after a closer too many, or after more of them: a member, or what
 * may be an item. An item counts only when a later closer matches nothing.
 */
const nextMember = /(?:\s*[}\]])*\s*,\s*"[^"\n]*"\s*:/y;
const nextItem =
    /(?:\s*[}\]])*\s*,\s*(?=["'“‘{[]|-?\d|(?:true|false|null)\b|[\p{L}_$][\p{L}\p{M}\p{N}_$-]*\s*:)/uy;

/**
 * What goes on after a text with a `"}` in it, such as `"type "}" now"`: the
 * rest of that text, and what follows its real end. The second form is for a
 * word in quotes, such as `"type {"id"} now"`.
 */
const textRest =
    /(?<="\s*[}\]])(?:"(?:\s*[}\]]|[^"\n]*"\s*[,}\]]|,\s*"[^"\n]*"\s*:)|\s*[^\s"[\]{}][^"\n[{]*"\s*(?:[}\]]|,\s*"[^"\n]*"\s*:))/y;

/** The mark that closes each quote mark that prose puts around a bracket. */
export const quotePairs: ReadonlyMap<string, string> = new Map([
    ['"', '"'],
    ["'", "'"],
    ["“", "”"],
    ["‘", "’"],
]);

/** The most checks that read up to the end of the text. */
const maximumChecks = 10;

/**
 * Reads the text from each `{` or `[` that may open a value, in order. It never
 * goes into a broken value that has clearly started as JSON.
 */
export function* readBrackets(text: string): Generator<BracketReadType> {
    // The most that may be read again, so hostile text stays fast.
    let rereadLeft = text.length;
    let checksLeft = maximumChecks;
    const bracket = /[[{]/g;
    for (let match = bracket.exec(text); match; match = bracket.exec(text)) {
        const { index } = match;
        const mark = quotePairs.get(text.charAt(index - 1));
        const isQuoted = mark !== undefined && text[index + 1] === mark;
        if (isQuoted && (createQuoteTest(mark)(text, index + 2) ?? true)) {
            continue;
        }

        const reader = createReader();
        const end = readText(reader, text, index);
        const isProse = isQuoteOfProse(reader);
        finishReader(reader);

        interval.lastIndex = index;
        if (reader.isClearlyJson && checksLeft > 0 && interval.test(text)) {
            checksLeft -= 1;
            const rest = createSkip(1, ")", "]");
            skipValue(rest, text, interval.lastIndex);
            // With a closer that matches its `[`, it is a broken value.
            reader.isClearlyJson = rest.depth === 0;
        }

        if (reader.isDone && !readAside(reader, text.charAt(index - 1))) {
            const isItemNext = checksLeft > 0 && isMatch(nextItem, text, end);
            if (isItemNext) checksLeft -= 1;
            const item = isItemNext ? nextItem.lastIndex : undefined;
            if (isContinued(text, end, item)) {
                reader.isFailed = true;
                reader.isClearlyJson = true;
            }
        }

        const isTooDeep =
            reader.isFailed && reader.frames.length >= maximumDepth;
        let valueEnd = end;
        let next = Math.max(end, index + 1);
        const lost = reader.lostBracket ?? reader.string?.bracket;
        if (isTooDeep) {
            valueEnd = text.length;
        } else if (reader.isFailed && reader.isClearlyJson) {
            // Never into it: a part of a broken value is not the answer.
            next = skipValue(
                createSkip(
                    countOpenBrackets(reader),
                    text.charAt(end - 1),
                    closerOf(match[0]),
                ),
                text,
                end,
            );
            // After a closer too many, the walk ended before the value did.
            while (isMatch(nextMember, text, next)) {
                next = skipValue(createSkip(1), text, nextMember.lastIndex);
            }

            valueEnd = next;
        } else if ((reader.isFailed || isProse) && lost !== undefined) {
            if (end - lost <= rereadLeft) {
                rereadLeft -= end - lost;
                next = lost;
            } else {
                // The answer may be in what is lost, so this is none.
                reader.isFailed = true;
                // The reading may have stopped inside a value: never into it.
                next = skipValue(
                    createSkip(reader.lostDepth ?? 0, text.charAt(end - 1)),
                    text,
                    next,
                );
            }
        }

        yield { reader, start: index, end, valueEnd, isProse };

        // Searching on would return a part of a value that is too deep.
        if (isTooDeep) return;

        bracket.lastIndex = next;
    }
}

/**
 * Reports whether the text ended inside a single-quoted string before any item
 * or key was read, as after the apostrophe of `[’90s]`.
 */
function isQuoteOfProse({ frames, string }: JsonReaderType): boolean {
    const [frame] = frames;

    return (
        string?.closers.includes("'") === true &&
        Object.keys(frame!.value).length === 0 &&
        frame!.key === ""
    );
}

/**
 * Reports whether a value goes on after the bracket that closed it at `end`, so
 * that what was read is only a part of it. `item` is where the next item starts.
 */
function isContinued(
    text: string,
    end: number,
    item: number | undefined,
): boolean {
    if (isMatch(nextMember, text, end) || isMatch(textRest, text, end)) {
        return true;
    }

    if (item === undefined) return false;

    // A list of values in prose has no closer that matches nothing.
    const rest = createSkip(1);
    skipValue(rest, text, item);

    return rest.depth === 0;
}

/** Reports whether a sticky pattern matches at `start`. */
function isMatch(pattern: RegExp, text: string, start: number): boolean {
    pattern.lastIndex = start;

    return pattern.test(text);
}

/**
 * Returns a test for a bracket with a quote on each side, fed the text after the
 * second one, `mark`, piece by piece. It answers `true` for a bracket that prose puts
 * in quotes, such as `"["`, which opens nothing, `false` for one whose second
 * quote opens a key or a text, as in `"{"a":1}"`, and `undefined` while the text
 * so far does not tell. That is so when a letter or digit follows the quote, or
 * a text that a quote closes before a `,` or `:`.
 */
export function createQuoteTest(
    mark: string,
): (text: string, from: number) => boolean | undefined {
    let state: "first" | "text" | "escape" | "closed" = "first";

    return (text, from) => {
        for (let index = from; index < text.length; index += 1) {
            const character = text.charAt(index);
            if (state === "first") {
                // A closing curly quote opens no key.
                if (mark === "”" || mark === "’") return true;
                if (/[\p{L}\p{N}_]/u.test(character)) return false;

                state = "text";
            }

            if (state === "closed") {
                if (!/\s/.test(character)) return !/[,:]/.test(character);
            } else if (state === "escape") {
                state = "text";
            } else if (character === "\\") {
                state = "escape";
            } else if (character === mark) {
                state = "closed";
            } else if (character === "\n") {
                return true;
            }
        }

        return undefined;
    };
}

/**
 * Returns a function that gives the value which a position of the text is a part
 * of, such as a code fence inside one of its strings. That is a value that
 * reads, or one that has clearly started as JSON, cut off and broken ones
 * included. A cut-off value counts too when the text starts with it. Ask for
 * positions in rising order, so the text is read once.
 */
export function createValueFinder(
    text: string,
): (position: number) => BracketReadType | undefined {
    const reads = readBrackets(text);
    let read: BracketReadType | void;

    return (position) => {
        // Not before the first call, as most texts have no position to ask for.
        read ??= reads.next().value;
        while (read && read.start < position) {
            if (read.valueEnd > position && isValue(text, read)) return read;

            read = reads.next().value;
        }

        return undefined;
    };
}

/** Reports whether a reading is of a value and not of a bracket of prose. */
function isValue(
    text: string,
    { reader, start, isProse }: BracketReadType,
): boolean {
    if (reader.isClearlyJson) return true;

    if (reader.isFailed) return reader.frames.length >= maximumDepth;

    return reader.isDone || (!isProse && text.slice(0, start).trim() === "");
}
