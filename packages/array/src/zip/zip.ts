import type { ZipModeType, ZipArgumentsType } from "./zip.type.js";
import { assertChoice } from "../utils/errors.util.js";
import { zipModes, zipRows } from "../utils/zip-rows.util.js";
import {
    readArrayList,
    readArraysArguments,
} from "../utils/argument-record.util.js";

/**
 * Builds tuples from the items at the same index in each array.
 *
 * `"longest"` is the default. A missing entry is `fillValue`, which
 * defaults to `undefined`. `"shortest"` stops at the shortest array.
 * `"strict"` throws when the lengths differ. An empty list returns `[]`.
 * A slot that is not an array makes the call return `undefined`. An
 * unknown `mode` throws before the list is read.
 *
 * A bare list of arrays is the same as `{ arrays }`.
 *
 * @throws {@link RangeError} When `mode` is not `"longest"`, `"shortest"`, or `"strict"`, or when `mode` is `"strict"` and the lengths differ.
 */
export function zip<Item>(
    arrays: readonly (readonly Item[])[],
): (Item | undefined)[][];
export function zip<Item>(
    zipArguments: ZipArgumentsType<Item>,
): (Item | undefined)[][] | undefined;
export function zip(
    zipArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function zip(zipArguments: object): unknown[][] | undefined;
export function zip(zipArguments: unknown): unknown[][] | undefined {
    const resolved =
        readArraysArguments<ZipArgumentsType<unknown>>(zipArguments);
    if (resolved === undefined) return undefined;

    assertChoice({
        functionName: "zip",
        name: "mode",
        value: resolved.mode,
        choices: zipModes,
    });
    const arrays = readArrayList<unknown>(resolved.arrays);
    if (arrays === undefined) return undefined;

    const mode: ZipModeType =
        resolved.mode === undefined ? "longest" : resolved.mode;
    return zipRows({
        functionName: "zip",
        arrays,
        mode,
        fillValue: resolved.fillValue,
    });
}
