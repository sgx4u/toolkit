import {
    createJsonScan,
    finishScan,
    scanJson,
} from "../utils/json-scan.util.js";
import type { JsonErrorType } from "./find-json-error.type.js";

/**
 * Finds the first place where text is not JSON, with its line and column.
 *
 * The check is strict JSON, as `JSON.parse` is: no comments, trailing commas or
 * single quotes. Unlike the error of `JSON.parse`, the message and the place
 * are the same in every runtime. Valid JSON returns `undefined`. A byte order
 * mark at the start is skipped, as {@link parseJson} skips it.
 *
 * @example
 * findJsonError('{"a": 1,}'); // { message: "A trailing comma is not allowed", offset: 8, line: 1, column: 9 }
 * findJsonError("[1,\n 2 3]"); // { message: "Expected ',' or ']'", offset: 7, line: 2, column: 4 }
 * findJsonError('{"a": 1}'); // undefined
 * @see {@link parseJson}
 * @see {@link parseJsonc} Accepts comments and trailing commas.
 * @see {@link repairJson}
 * @see {@link findJsonPointerPosition} Finds where a pointer stands in text.
 */
export function findJsonError(text: string): JsonErrorType | undefined {
    const start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
    const scan = createJsonScan(start);
    scanJson(scan, text, start);
    scan.offset = text.length;
    finishScan(scan);

    return scan.error;
}
