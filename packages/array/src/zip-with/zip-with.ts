import type { ZipRowType } from "../zip/zip.type.js";
import type { ZipWithArgumentsType } from "./zip-with.type.js";
import { zipRows } from "../utils/zip.util.js";

/**
 * Combines the items at the same index of each array with `combine`.
 *
 * The tuples are the same as in `zip`. `combine` is called once per tuple with
 * the tuple as one array, not as separate arguments, so a long list of arrays
 * is safe, and with the tuple's index. An empty list of arrays gives `[]` and
 * never calls `combine`. The inputs are not mutated, and there is no size
 * limit.
 *
 * @throws {@link RangeError} When `mode` is `"strict"` and the lengths differ.
 * @example
 * zipWith({ arrays: [[1, 2], [10, 20]], combine: ([a, b]) => `${a}-${b}` }) // ["1-10", "2-20"]
 * @see {@link zip} Returns the tuples without combining them.
 */
export function zipWith<
    Arrays extends readonly (readonly unknown[])[] | [],
    Result,
    Fill = undefined,
>({
    arrays,
    combine,
    mode = "longest",
    fillValue,
}: ZipWithArgumentsType<Arrays, Result, Fill>): Result[] {
    const rows = zipRows({ functionName: "zipWith", arrays, mode, fillValue });

    return rows.map((row, index) =>
        combine(row as ZipRowType<Arrays, Fill>, index),
    );
}
