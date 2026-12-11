import type { ZipModeType } from "../zip/zip.type.js";
import type { ZipWithArgumentsType } from "./zip-with.type.js";
import { assertChoice } from "../utils/errors.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import { zipModes, zipRows } from "../utils/zip-rows.util.js";
import {
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

/**
 * Combines the items at the same index with `combine`.
 *
 * The length policy matches `zip`. `combine` receives each tuple as one
 * array, plus its index. It is required and is checked before the list is
 * read. An empty list returns `[]` and does not call `combine`. A slot that
 * is not an array returns `undefined`.
 *
 * @throws {@link TypeError} When `combine` is not a function.
 * @throws {@link RangeError} When `mode` is unknown, or when `mode` is `"strict"` and the lengths differ.
 */
export function zipWith<Result>(
    zipWithArguments: ZipWithArgumentsType<Result>,
): Result[] | undefined;
export function zipWith(
    zipWithArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function zipWith(zipWithArguments: object): unknown[] | undefined;
export function zipWith(zipWithArguments: unknown): unknown[] | undefined {
    const resolved =
        readArgumentRecord<ZipWithArgumentsType<unknown>>(zipWithArguments);
    if (resolved === undefined) return undefined;

    const combine = readCombine(resolved.combine);
    assertChoice({
        functionName: "zipWith",
        name: "mode",
        value: resolved.mode,
        choices: zipModes,
    });
    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    const mode: ZipModeType =
        resolved.mode === undefined ? "longest" : resolved.mode;
    // One array per call, not `combine(...row)`: spreading a row from many
    // arrays would overflow the call stack.
    return zipRows({
        functionName: "zipWith",
        arrays,
        mode,
        fillValue: resolved.fillValue,
    }).map((row, index) => combine(row, index));
}

/**
 * @throws {@link TypeError} When `combine` is not a function.
 */
function readCombine(
    combine: unknown,
): (items: unknown[], index: number) => unknown {
    assertFunction({
        functionName: "zipWith",
        name: "combine",
        value: combine,
    });
    return combine as (items: unknown[], index: number) => unknown;
}
