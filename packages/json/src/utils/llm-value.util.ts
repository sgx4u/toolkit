import { extractJson } from "../extract-json/extract-json.js";
import { createValueFinder } from "./bracket.util.js";
import { listFencedBlocks } from "./fence.util.js";
import { createReader, finishReader, readText } from "./json-reader.util.js";

/** What `\n`, `\r` and `\t` stand for in text that was escaped as a whole. */
const lineMarks: Record<string, string> = { n: "\n", r: "\r", t: "\t" };

/**
 * Reads the JSON value of model text, also when every quote in it is escaped,
 * as in a value that was written into a string twice.
 */
export function readLlmValue(
    text: string,
): { value: unknown; isComplete: boolean } | undefined {
    const read = readValue(text);
    const isEscaped = /[[{][^"[{]*\\"/.test(text);
    if (read !== undefined || !isEscaped) return read;

    return readValue(
        text.replace(
            /\\(["\\nrt])/g,
            (_, mark: string) => lineMarks[mark] ?? mark,
        ),
    );
}

/**
 * Reads the whole text when it is one value, else the first object or array in
 * it, else a single fenced or bare value.
 */
function readValue(
    text: string,
): { value: unknown; isComplete: boolean } | undefined {
    // White space at the end shows that a number before it is whole.
    const whole = readWhole(text.trimStart());
    if (whole?.isComplete) return whole;

    const extracted = extractJson(text);
    if (extracted !== undefined) return readWhole(extracted);

    // A fence inside a value opens no block.
    const findOuter = createValueFinder(text);
    const block = listFencedBlocks(text).find(
        ({ index }) => findOuter(index) === undefined,
    );

    return readWhole(block?.content ?? text);
}

/** Reads text that holds one value and nothing after it. */
function readWhole(
    text: string,
): { value: unknown; isComplete: boolean } | undefined {
    const reader = createReader();
    const end = readText(reader, text);
    finishReader(reader);
    if (reader.isFailed || text.slice(end).trim() !== "") return undefined;

    if (!reader.hasRoot) return undefined;

    return { value: reader.root, isComplete: reader.isDone };
}
