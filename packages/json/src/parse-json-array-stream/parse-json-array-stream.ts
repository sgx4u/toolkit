import type { JsonErrorType } from "../find-json-error/find-json-error.type.js";
import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import { parseJson } from "../parse-json/parse-json.js";
import {
    createJsonScan,
    finishScan,
    scanJson,
} from "../utils/json-scan.util.js";
import type {
    JsonScanHooksType,
    JsonScanType,
} from "../utils/json-scan.util.js";
import { readChunks } from "../utils/read-chunks.util.js";
import type { ParseJsonArrayStreamArgumentsType } from "./parse-json-array-stream.type.js";

/** Follows the check of a document to the items of one array in it. */
type ItemReaderType = {
    hooks: JsonScanHooksType;
    /** The text of a finished item that has not been taken. */
    item: string | undefined;
    isDone: boolean;
    /** Keeps the unfinished text of `chunk` before the next chunk comes. */
    keep: (chunk: string) => void;
    /** Sets the chunk that the hooks' indexes point into. */
    use: (chunk: string) => void;
};

/**
 * Yields each item of a JSON array as soon as it has arrived in a stream.
 *
 * The chunks are text or UTF-8 bytes. Only the text of one item is held, so a
 * file of any size can be read. The array is the whole document, or the one
 * `pointer` names. Reading stops where the array closes, so what follows it is
 * not checked, and the source is cancelled. For a `pointer` that is not a JSON
 * Pointer, a `ReadableStream` is cancelled and another source is not touched.
 * Of two equal keys the first that leads to an array is read, since its items
 * are yielded before the second arrives. The JSON is strict. An item is parsed
 * as {@link parseJson} parses it, so an integer beyond the safe range is
 * rounded. An item that is cut off is not yielded. A problem in the text ends
 * the loop and goes to `onInvalidJson`, so pass it to tell a whole array from a
 * part of one. In a source of bytes, its `offset` does not count a byte order
 * mark at the start.
 *
 * @throws When the source itself fails, with the source's error, or with what
 * `onInvalidJson` throws.
 * @decision An error that `onInvalidJson` throws ends the loop, because a caller
 * that throws there wants a part of an array to be a failure.
 * @example
 * const source = new ReadableStream<string>({
 *     start(controller) {
 *         controller.enqueue('{"items": [{"id": 1}, {"i');
 *         controller.enqueue('d": 2}]}');
 *         controller.close();
 *     },
 * });
 * const items = [];
 * for await (const item of parseJsonArrayStream({ source, pointer: "/items" })) {
 *     items.push(item);
 * }
 * items; // [{ id: 1 }, { id: 2 }]
 * @see {@link parseNdjsonStream}
 * @see {@link createJsonStream}
 */
export async function* parseJsonArrayStream({
    source,
    pointer = "",
    onInvalidJson,
}: ParseJsonArrayStreamArgumentsType): AsyncGenerator<
    unknown,
    void,
    undefined
> {
    const report = (error: JsonErrorType) => {
        // An `async` report that rejects must not go unhandled.
        Promise.resolve(onInvalidJson?.(error)).catch(() => undefined);
    };
    const target = parseJsonPointer(pointer);
    if (target === undefined) {
        // Nothing will be read, so a stream such as a `fetch` body is closed.
        if ("getReader" in source) source.cancel().catch(() => undefined);
        report(describeProblem("The pointer is not a JSON Pointer"));
        return;
    }

    const scan = createJsonScan();
    const reader = createItemReader(scan, target);
    let isFirst = true;
    for await (const chunk of readChunks(source)) {
        let index = isFirst && chunk.charCodeAt(0) === 0xfeff ? 1 : 0;
        if (isFirst && chunk !== "") {
            scan.lineStart = index;
            isFirst = false;
        }

        reader.use(chunk);
        while (index < chunk.length) {
            index = scanJson(scan, chunk, index, reader.hooks);
            if (reader.item !== undefined) {
                const value = parseJson(reader.item);
                reader.item = undefined;
                if (value === undefined) {
                    report(describeProblem("An item nests too deep to parse"));
                    return;
                }

                yield value;
            }

            if (scan.error) report(scan.error);
            if (scan.error || reader.isDone) return;
        }

        reader.keep(chunk);
        scan.offset += chunk.length;
    }

    finishScan(scan);
    report(scan.error ?? describeProblem("No array is at the pointer"));
}

/** Describes a problem that has no place in the text. */
function describeProblem(message: string): JsonErrorType {
    return { message, offset: 0, line: 1, column: 1 };
}

/** Returns the hooks that collect the items of the array at `target`. */
function createItemReader(
    scan: JsonScanType,
    target: string[],
): ItemReaderType {
    // The key or index of the value being read in each open container on the
    // way to the target.
    const keys: string[] = [];
    const indexes: number[] = [];
    let matched = 0;
    let isInside = false;
    let chunk = "";
    let start = -1;
    let parts: string[] = [];

    /** Returns the unfinished text up to `end`, and forgets it. */
    function takeText(end: number): string {
        const text = parts.join("") + chunk.slice(start, end);
        parts = [];
        start = -1;

        return text;
    }

    const reader: ItemReaderType = {
        item: undefined,
        isDone: false,
        hooks: {
            start(index, isKey, first) {
                const depth = scan.stack.length;
                if (isKey) {
                    if (matched === depth) start = index;
                    return;
                }

                if (isInside) {
                    if (depth === target.length + 1) start = index;
                    return;
                }

                if (matched !== depth) return;

                if (depth > 0) {
                    const isArray = scan.stack[depth - 1];
                    if (isArray) {
                        indexes[depth - 1]! += 1;
                    }

                    const key = isArray
                        ? String(indexes[depth - 1])
                        : keys[depth - 1];
                    if (key !== target[depth - 1]) return;
                }

                matched = depth + 1;
                indexes[depth] = -1;
                isInside = depth === target.length && first === "[";
            },
            end(index, isKey) {
                const depth = scan.stack.length;
                if (isKey) {
                    if (!isInside && start >= 0) {
                        keys[depth - 1] = JSON.parse(takeText(index)) as string;
                    }

                    return false;
                }

                if (isInside && depth === target.length + 1) {
                    reader.item = takeText(index);
                    return true;
                }

                if (isInside && depth === target.length) {
                    reader.isDone = true;
                    return true;
                }

                matched = Math.min(matched, depth);

                return false;
            },
        },
        use(next) {
            chunk = next;
        },
        keep(finished) {
            if (start < 0) return;

            parts.push(finished.slice(start));
            start = 0;
        },
    };

    return reader;
}
