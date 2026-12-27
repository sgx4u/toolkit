import { parseJson } from "../parse-json/parse-json.js";
import { readChunks } from "../utils/read-chunks.util.js";
import type { ParseNdjsonStreamArgumentsType } from "./parse-ndjson-stream.type.js";

/**
 * Yields the value of each line of a stream of JSON Lines.
 *
 * The chunks are text or UTF-8 bytes. A line, or a character of the bytes, may
 * be split across chunks, and the last line needs no line break.
 * Blank lines are skipped. A line that is not JSON, such as a last line that was
 * cut off, goes to `onInvalidLine` and the stream continues. Values are parsed
 * as {@link parseJson} parses them, so a byte order mark at the start of the
 * stream is skipped and an integer beyond the safe range is rounded. Leaving the
 * loop early cancels the source.
 *
 * @throws When the source itself fails, with the source's error, or with what
 * `onInvalidLine` throws.
 * @decision An error that `onInvalidLine` throws ends the loop, because a caller
 * that throws there wants to stop at the bad line.
 * @example
 * const source = new ReadableStream<string>({
 *     start(controller) {
 *         controller.enqueue('{"a":1}\n{"a"');
 *         controller.enqueue(":2}");
 *         controller.close();
 *     },
 * });
 * const values = [];
 * for await (const value of parseNdjsonStream({ source })) values.push(value);
 * values; // [{ a: 1 }, { a: 2 }]
 * @see {@link parseJsonArrayStream}
 */
export async function* parseNdjsonStream({
    source,
    onInvalidLine,
}: ParseNdjsonStreamArgumentsType): AsyncGenerator<unknown, void, undefined> {
    let lineNumber = 0;
    for await (const line of readLines(source)) {
        lineNumber += 1;
        if (line.trim() === "") continue;

        const value = parseJson(line);
        if (value !== undefined) {
            yield value;
            continue;
        }

        const report = onInvalidLine?.(line.replace(/\r$/, ""), lineNumber);
        // An `async` report that rejects must not go unhandled.
        Promise.resolve(report).catch(() => undefined);
    }
}

/** Yields each line of the source, without its `\n`. */
async function* readLines(
    source: ParseNdjsonStreamArgumentsType["source"],
): AsyncGenerator<string, void, undefined> {
    let rest = "";
    for await (const chunk of readChunks(source)) {
        if (!chunk.includes("\n")) {
            rest += chunk;
            continue;
        }

        const lines = (rest + chunk).split("\n");
        rest = lines.pop()!;
        yield* lines;
    }

    yield rest;
}
