import { readAside } from "../utils/aside.util.js";
import { createValueFinder, readBrackets } from "../utils/bracket.util.js";
import { listFencedBlocks } from "../utils/fence.util.js";

/**
 * Returns the first JSON object or array in model text.
 *
 * A block fenced as `json`, or one with no language that starts with `{` or
 * `[`, is searched before the rest of the text. An opening fence starts a line
 * or ends one. The result is the model's own text, so it may still need
 * {@link repairJson}. A value that the text ends inside is returned up to the
 * end. Text with no object or array returns `undefined`.
 *
 * A fence inside a value that starts before it, such as Markdown in one of its
 * texts, is a part of that value and opens no block. This holds for a value that
 * reads, for a cut-off or broken one that has clearly started as JSON, and for a
 * cut-off one that the text starts with.
 *
 * No part of a broken value of JSON is returned. A bracket has clearly started
 * as JSON when `{` is followed by a key, quoted or not, and then by anything
 * but a plain word, such as a colon, or by `true`, `false` or `null`, or when
 * that key is empty or holds a `:`, `{` or `[`, as one with a quote missing; or when
 * the first item of `[` is an object or array, or a comma follows an item, or
 * an item starts with `\"`, `\n`, `\r` or `\t`, as in JSON that was escaped as
 * a whole. A value that goes on after its last bracket, as after a `}` too many
 * or a `"}` inside a text, cannot be read either. When such a value cannot be
 * read, the search goes on after its matching bracket, and finds nothing more
 * when there is none. Another bracket that cannot be read, such as
 * `[see below]`, `["a" is required]` or `{curly}`, is a part of the prose, and
 * the search goes on where the reading stopped.
 *
 * A half-open interval of prose, such as `[0, 1)` or `[0, n)`, is a part of the
 * prose too, so the value after it is found. It counts as broken JSON when a
 * later bracket closes its `[`, as the `]` of a `(0, 1]` after the value does,
 * and so does each interval after the tenth.
 *
 * Brackets that look like a part of the prose are returned only when no object
 * or other array is found: one number such as the citation `[1]`, a list of up
 * to five whole numbers such as `[1, 2]`, an empty array or object, an array
 * directly after a word, such as `data["name"]`, an array of one text with a
 * quote that is not escaped, such as `["asc" | "desc"]`, and a single-quoted
 * text that never ends, such as `[’90s]`. An array after a word is a value all
 * the same when it holds an object, or when it holds an array and the word does
 * not end in a Latin letter or a digit, as in `结果是[[1, 2]]`.
 *
 * A bracket that prose puts in quotes by itself, such as `"["`, opens nothing.
 * A value written inside quotes, such as `"{"a": 1}"`, is read as the value.
 *
 * A quote in the prose can take a later bracket into a string. The search goes
 * back for that bracket, reading at most the length of the text a second time.
 * Past that, as after two such quotes, the value in the string is not found.
 *
 * @example
 * extractJson('Sure: {"a": 1} Done.'); // '{"a": 1}'
 * extractJson("```json\n[1, 2"); // "[1, 2"
 * extractJson('Set tags[] to {"a": 1}'); // '{"a": 1}'
 * extractJson('In [0, 1): {"a": 1}'); // '{"a": 1}'
 * extractJson('"{"a": {"b": 1}}"'); // '{"a": {"b": 1}}'
 * extractJson('{"a" 1, "b": [2]}'); // undefined
 * extractJson("No data"); // undefined
 * @see {@link parseLlmJson}
 */
export function extractJson(text: string): string | undefined {
    const findOuter = createValueFinder(text);
    for (const block of listFencedBlocks(text)) {
        const isJson =
            block.language === "json" ||
            (block.language === "" && /^\s*[[{]/.test(block.content));
        if (!isJson) continue;

        const found = findValue(block.content);
        if (found === undefined) continue;

        // A fence in a text of a value that starts before it opens no block.
        if (findOuter(block.index)) continue;

        if (found.isDone) return found.text;

        // The closing fence may stand in a text of the value itself.
        const longer = findValue(text.slice(block.start));

        return longer?.isDone === true && longer.start === found.start
            ? longer.text
            : found.text;
    }

    return findValue(text)?.text;
}

/** A value in a text, and whether it ends there. */
type FoundType = { text: string; start: number; isDone: boolean };

/**
 * Returns the first object or array that the tolerant reader accepts, by the
 * rules above. An aside of the prose counts only when nothing else does: a list
 * of numbers first, then another aside, and one number in brackets last.
 */
function findValue(text: string): FoundType | undefined {
    let numbers: FoundType | undefined;
    let aside: FoundType | undefined;
    let citation: FoundType | undefined;
    for (const read of readBrackets(text)) {
        const { reader, start, end, isProse } = read;
        if (reader.isFailed) continue;

        const value = {
            text: text.slice(start, end),
            start,
            isDone: reader.isDone,
        };
        const kind = isProse
            ? "other"
            : readAside(reader, text.charAt(start - 1));
        if (kind === undefined) return value;

        if (kind === "citation") citation ??= value;
        else if (kind === "numbers") numbers ??= value;
        else aside ??= value;
    }

    return numbers ?? aside ?? citation;
}
