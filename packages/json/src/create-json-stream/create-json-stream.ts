import { maximumDepth } from "../constants/depth.constant.js";
import { readAside } from "../utils/aside.util.js";
import { createQuoteTest, quotePairs } from "../utils/bracket.util.js";
import {
    closerOf,
    countOpenBrackets,
    createReader,
    readText,
    takeSnapshot,
} from "../utils/json-reader.util.js";
import { createSkip, skipValue } from "../utils/skip-value.util.js";
import type { SkipType } from "../utils/skip-value.util.js";
import type { JsonStreamType } from "./create-json-stream.type.js";

/**
 * Returns a reader for a JSON object or array that a model streams.
 *
 * Push each chunk of text and read the value so far whenever it is wanted.
 * Prose and a code fence before the value are skipped, a bracket in quotes such
 * as `"["` included, and text after the value is ignored. Quotes on each side of
 * a bracket may also be a whole value written inside quotes, so after `"["` the
 * stream may wait for the next quote or a line break, and shows nothing from
 * that bracket until then. A cut-off string shows as far as it has arrived, or
 * up to a quote in it that may or may not close it, until more text decides; a
 * number or literal shows once something follows it. A value nested past 500
 * levels ends the reading. A part of a broken value is never shown: once a
 * bracket has clearly started as JSON, as {@link extractJson} describes, and
 * then cannot be read, the stream skips to its matching bracket. It cannot look
 * ahead to tell a half-open interval such as `[0, 1)` from such a value, so one
 * in the prose hides what follows, where {@link extractJson} finds it. Nor can
 * it see that a value goes on after a `}` or `]` too many: it shows what that
 * bracket closed with `complete: true`, where {@link extractJson} finds nothing.
 * It takes the first value, also when a later block is fenced as `json`, and it
 * does not read JSON whose quotes are all escaped.
 *
 * Brackets that look like a part of the prose show with `complete: false` when
 * the text holds anything else but space and a code fence, and an object or
 * other array that follows replaces them: one number such as the
 * citation `[1]`, a list of up to five whole numbers such as `[1, 2]`, an empty
 * array or object, an array directly after a word, such as `data["name"]`, and
 * an array of one text with a quote that is not escaped, such as
 * `["asc" | "desc"]`. As for {@link extractJson}, an array after a word that
 * holds an object is a value.
 *
 * The stream does not go back for a later bracket, so small chunks stay cheap.
 * So a quote in the prose, such as `[’90s]` or `["a" is required]`, can hide
 * the value after it, where {@link extractJson} goes back for it. Each read
 * returns a value that later chunks do not change, so it copies the arrays and
 * objects that are still open: on a very long list, do not read after every
 * small chunk.
 *
 * @decision A list such as `[]` or `[1, 2]` that is the whole reply so far shows
 * with `complete: true`, because a model answers "no results" that way. Prose
 * that follows turns it to `false`.
 * @example
 * const stream = createJsonStream();
 * stream.push('Sure! {"name": "Ad');
 * stream.read(); // { value: { name: "Ad" }, complete: false }
 * stream.push('a", "age": 36}');
 * stream.read(); // { value: { name: "Ada", age: 36 }, complete: true }
 * @see {@link extractJson}
 * @see {@link parsePartialJson}
 * @see {@link parseJsonArrayStream}
 */
export function createJsonStream(): JsonStreamType {
    let reader = createReader();
    let isStarted = false;
    // The mark that would close the quote right before the bracket.
    let mark: string | undefined;
    // Set while it is not known whether the quotes hold the bracket alone, with
    // the text of earlier chunks since the second quote.
    let quoted:
        | {
              test: ReturnType<typeof createQuoteTest>;
              mark: string;
              held: string;
          }
        | undefined;
    let isTooDeep = false;
    let skip: SkipType | undefined;
    let lastCharacter = "";
    let before = "";
    let opener = "";
    let numbers: object | undefined;
    let aside: object | undefined;
    let citation: object | undefined;
    // The text outside the brackets of such values, of which the start is enough.
    let around = "";
    const addAround = (text: string) => {
        if (around.length >= 100) return;

        around = (around + text).replace(/\s+/g, " ").slice(0, 100);
    };

    return {
        push(chunk) {
            let from = 0;
            while (from < chunk.length && !reader.isDone && !isTooDeep) {
                if (skip) {
                    from = skipValue(skip, chunk, from);
                    if (skip.depth === 0) skip = undefined;
                    continue;
                }

                if (!isStarted) {
                    const bracket = /[[{]/g;
                    bracket.lastIndex = from;
                    const match = bracket.exec(chunk);
                    addAround(chunk.slice(from, match?.index));
                    if (match === null) break;

                    from = match.index;
                    opener = match[0];
                    isStarted = true;
                    before = from > 0 ? chunk.charAt(from - 1) : lastCharacter;
                    mark = quotePairs.get(before);
                    readText(reader, opener);
                    from += 1;
                    continue;
                }

                if (mark !== undefined && chunk[from] === mark) {
                    quoted = { test: createQuoteTest(mark), mark, held: "" };
                    mark = undefined;
                    from += 1;
                    continue;
                }

                mark = undefined;
                if (quoted) {
                    const isAlone = quoted.test(chunk, from);
                    if (isAlone === undefined) {
                        quoted.held += chunk.slice(from);
                        break;
                    }

                    const { held, mark: second } = quoted;
                    quoted = undefined;
                    if (!isAlone) {
                        readText(reader, second + held);
                        continue;
                    }

                    // The bracket opens nothing: search the text after it.
                    reader = createReader();
                    isStarted = false;
                    lastCharacter = second;
                    chunk = held + chunk;
                    continue;
                }

                from = readText(reader, chunk, from);
                const kind = readAside(reader, before);
                if (kind === "citation") citation ??= reader.root as object;
                else if (kind === "numbers") numbers ??= reader.root as object;
                else if (kind) aside ??= reader.root as object;

                // Searching on would show a part of a value that is too deep.
                isTooDeep =
                    reader.isFailed && reader.frames.length >= maximumDepth;
                if (reader.isFailed) addAround("a bracket of the prose");
                if (reader.isFailed || kind) {
                    // The brackets that a quote of the prose took into a
                    // string are skipped too, so no part of them is shown.
                    const depth = reader.isClearlyJson
                        ? countOpenBrackets(reader)
                        : (reader.lostDepth ?? 0);
                    if (reader.isFailed) {
                        skip = createSkip(
                            depth,
                            from > 0 ? chunk.charAt(from - 1) : lastCharacter,
                            reader.isClearlyJson ? closerOf(opener) : undefined,
                        );
                    }

                    reader = createReader();
                    isStarted = false;
                }
            }

            lastCharacter = chunk.at(-1) ?? lastCharacter;
        },
        read() {
            const snapshot = quoted ? undefined : takeSnapshot(reader);
            if (snapshot) {
                return { value: snapshot.value, complete: reader.isDone };
            }

            const found = numbers ?? aside ?? citation;

            if (!found) return undefined;

            const value = Array.isArray(found) ? [...(found as unknown[])] : {};

            return { value, complete: isOnlyFence(around) };
        },
    };
}

/** Reports whether a text holds only space and code fences, whole or begun. */
function isOnlyFence(text: string): boolean {
    return /^\s*(?:`+[\w+-]*(?:\s+|$))*$/.test(text);
}
