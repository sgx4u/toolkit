import type { ZipArgumentsType, ZipRowType } from "./zip.type.js";
import { readArraysArguments } from "../utils/arguments.util.js";
import { zipRows } from "../utils/zip.util.js";

/**
 * Builds tuples from the items at the same index in each array.
 *
 * By default it makes as many tuples as the longest array and fills a missing
 * entry with `fillValue`. A bare list of arrays is the same as `{ arrays }`,
 * and each position of a tuple is typed by its own array. An empty list of
 * arrays gives `[]` in every mode, and `"shortest"` gives `[]` when any array
 * is empty. Each tuple is a new array and the inputs are not mutated. The
 * result grows with the longest array times the number of arrays, and there is
 * no size limit.
 *
 * @throws {@link RangeError} When `mode` is `"strict"` and the lengths differ. The message names the first array whose length differs from the first array's.
 * @example
 * zip([[1, 2], ["a", "b"]]) // [[1, "a"], [2, "b"]]
 * zip({ arrays: [[1, 2], [3]], fillValue: 0 }) // [[1, 3], [2, 0]]
 * zip({ arrays: [[1, 2, 3], [4, 5]], mode: "shortest" }) // [[1, 4], [2, 5]]
 * @see {@link zipWith} Combines each tuple with a function instead of returning it.
 * @see {@link unzip} Turns rows back into columns.
 * @see {@link interleave} Gives one flat list instead of tuples.
 * @see {@link joinByKey} Pairs items of two arrays by key.
 */
export function zip<Arrays extends readonly (readonly unknown[])[] | []>(
    arrays: Arrays,
): ZipRowType<Arrays>[];
export function zip<
    Arrays extends readonly (readonly unknown[])[] | [],
    Fill = undefined,
>(zipArguments: ZipArgumentsType<Arrays, Fill>): ZipRowType<Arrays, Fill>[];
export function zip(
    input:
        | readonly (readonly unknown[])[]
        | ZipArgumentsType<readonly (readonly unknown[])[], unknown>,
): unknown[][] {
    const {
        arrays,
        mode = "longest",
        fillValue,
    } = readArraysArguments<
        ZipArgumentsType<readonly (readonly unknown[])[], unknown>
    >(input);

    return zipRows({ functionName: "zip", arrays, mode, fillValue });
}
