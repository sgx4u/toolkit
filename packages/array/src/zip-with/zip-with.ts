import type { ZipModeType } from "../zip/zip.type.js";
import type { ZipWithArgumentsType } from "./zip-with.type.js";
import { readItem } from "../utils/array.util.js";
import { assertChoice } from "../utils/errors.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import {
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

const zipModes = ["longest", "shortest", "strict"] as const;

/**
 * Combines the items at the same index with `combine`.
 *
 * The length policy matches `zip`. `combine` is required and is checked
 * before the list is read. An empty list returns `[]` and does not call
 * `combine`. A slot that is not an array returns `undefined`.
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
    return combineRows({
        arrays,
        width: tupleCount({ arrays, mode }),
        fillValue: resolved.fillValue,
        combine,
    });
}

/**
 * @throws {@link TypeError} When `combine` is not a function.
 */
function readCombine(combine: unknown): (...items: unknown[]) => unknown {
    assertFunction({
        functionName: "zipWith",
        name: "combine",
        value: combine,
    });
    return combine as (...items: unknown[]) => unknown;
}

/**
 * @param fillValue - Value used when an array has no item at that index.
 */
function combineRows({
    arrays,
    width,
    fillValue,
    combine,
}: {
    arrays: readonly (readonly unknown[])[];
    width: number;
    fillValue: unknown;
    combine: (...items: unknown[]) => unknown;
}): unknown[] {
    const result: unknown[] = [];
    for (let column = 0; column < width; column += 1) {
        const row: unknown[] = [];
        for (const array of arrays) {
            row.push(
                column < array.length
                    ? readItem({ array, index: column })
                    : fillValue,
            );
        }

        result.push(combine(...row));
    }

    return result;
}

/**
 * @throws {@link RangeError} When `mode` is `"strict"` and the lengths differ.
 */
function tupleCount({
    arrays,
    mode,
}: {
    arrays: readonly (readonly unknown[])[];
    mode: ZipModeType;
}): number {
    if (arrays.length === 0) return 0;

    const lengths: number[] = [];
    for (const array of arrays) {
        lengths.push(array.length);
    }

    if (mode === "strict" && lengths.some((length) => length !== lengths[0])) {
        throw new RangeError(
            `zipWith: expected "arrays" to have the same length when "mode" is "strict", but received ${lengths}.`,
        );
    }

    let width = lengths[0] as number;
    for (const length of lengths) {
        if (mode === "shortest" && length < width) {
            width = length;
        }

        if (mode !== "shortest" && length > width) {
            width = length;
        }
    }

    return width;
}
