import {
    createReader,
    finishReader,
    readText,
} from "../utils/json-reader.util.js";
import type { PartialJsonType } from "./parse-partial-json.type.js";

/**
 * Parses JSON that may be cut off at any point.
 *
 * A cut-off string is kept. After a quote in it that may or may not close it,
 * the rest is left out until more text decides: `{"a": "the " big` gives
 * `"the "`. A cut-off key, a key with no value and a partial literal are left
 * out, and so is a number at the very end of an open object or array, which may
 * still grow. The ordinary mistakes {@link repairJson} repairs are accepted,
 * except quotes that are all escaped, and comments may follow the value. Text
 * that is empty or unreadable returns `undefined`, and so does a cut-off key that
 * holds a `:` and a closer, such as `{"a": 1, "x}:`, because it looks like a key
 * with a quote missing. The text must start at the
 * value; use {@link extractJson} first for a model reply.
 *
 * @example
 * parsePartialJson('{"name": "Ad'); // { value: { name: "Ad" }, complete: false }
 * parsePartialJson("[1, 2, 3"); // { value: [1, 2], complete: false }
 * parsePartialJson('{"a": 1}'); // { value: { a: 1 }, complete: true }
 */
export function parsePartialJson(text: string): PartialJsonType | undefined {
    const reader = createReader();
    const end = readText(reader, text);
    if (!isBlank(text.slice(end))) return undefined;

    finishReader(reader);
    if (reader.isFailed) return undefined;

    return reader.hasRoot
        ? { value: reader.root, complete: reader.isDone }
        : undefined;
}

/** Reports whether `text` holds only space and comments. */
function isBlank(text: string): boolean {
    // One piece at a time: a repeated group overflows on a very long text.
    const blank = /\s+|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y;
    while (blank.lastIndex < text.length) {
        if (!blank.test(text)) return false;
    }

    return true;
}
