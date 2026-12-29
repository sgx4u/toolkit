import { parseJsonPointer } from "../parse-json-pointer/parse-json-pointer.js";
import { findItem, readDocument } from "../utils/json-document.util.js";
import type { ItemType } from "../utils/json-document.util.js";
import type {
    FindJsonPointerPositionArgumentsType,
    JsonPointerPositionType,
} from "./find-json-pointer-position.type.js";

/**
 * Finds where the value or the key of a JSON Pointer stands in JSON text.
 *
 * Use it to report a problem that a check of the parsed value found, such as a
 * schema error at `/scripts/build`, as a line and column of the file. The text
 * is JSON, or JSONC with comments and trailing commas. A byte order mark at the
 * start is skipped. Lines and columns are counted as {@link findJsonError}
 * counts them. When a key is written twice, the last one is found, which is the
 * one that a parser keeps.
 *
 * Each call reads the whole text.
 *
 * @returns The position, or `undefined` when the text is not JSON, the pointer
 * is not valid, names `__proto__` or leads nowhere, or a key is asked of the
 * whole document or of an item of an array.
 * @example
 * const text = '{\n  "scripts": { "build": "tsc" }\n}';
 * findJsonPointerPosition({ text, pointer: "/scripts/build" }); // { offset: 26, endOffset: 31, line: 2, column: 25 }
 * findJsonPointerPosition({ text, pointer: "/scripts/build", target: "key" }); // { offset: 17, endOffset: 24, line: 2, column: 16 }
 * findJsonPointerPosition({ text, pointer: "/scripts/test" }); // undefined
 * @see {@link findJsonError} Says where text that is not JSON goes wrong.
 * @see {@link getJsonPointerValue} Reads the value of a parsed document.
 * @see {@link editJsonText}
 */
export function findJsonPointerPosition({
    text,
    pointer,
    target = "value",
}: FindJsonPointerPositionArgumentsType): JsonPointerPositionType | undefined {
    const path = parseJsonPointer(pointer);
    if (!path || path.includes("__proto__")) return undefined;

    let node = readDocument(text);
    let item: ItemType | undefined;
    for (const token of path) {
        item = node?.items && findItem(node, token);
        node = item?.value;
    }

    if (!node) return undefined;
    if (target === "value") return locate(text, node.start, node.end);

    return item?.keyEnd === undefined
        ? undefined
        : locate(text, item.start, item.keyEnd);
}

/** Adds the line and column of `offset` to a span of the text. */
function locate(
    text: string,
    offset: number,
    endOffset: number,
): JsonPointerPositionType {
    const lines = text.slice(0, offset).split("\n");
    const isAfterMark = lines.length === 1 && text.charCodeAt(0) === 0xfeff;

    return {
        offset,
        endOffset,
        line: lines.length,
        column: lines.at(-1)!.length + (isAfterMark ? 0 : 1),
    };
}
