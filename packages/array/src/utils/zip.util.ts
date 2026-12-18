import type { ZipModeType } from "../zip/zip.type.js";

/**
 * Builds one tuple per index, as many as `mode` keeps. `fillValue` is used when
 * an array has no item at that index, and `functionName` is the caller named in
 * the `"strict"` error.
 *
 * @throws {@link RangeError} When `mode` is `"strict"` and the lengths differ.
 */
export function zipRows({
    functionName,
    arrays,
    mode,
    fillValue,
}: {
    functionName: string;
    arrays: readonly (readonly unknown[])[];
    mode: ZipModeType;
    fillValue: unknown;
}): unknown[][] {
    const width = countTuples({ functionName, arrays, mode });

    return Array.from({ length: width }, (_, index) =>
        arrays.map((array) =>
            index < array.length ? array[index] : fillValue,
        ),
    );
}

/**
 * Turns rows into columns. A row shorter than the longest leaves `undefined` in
 * its missing cells.
 */
export function rowsToColumns<Item>(
    rows: readonly (readonly Item[])[],
): (Item | undefined)[][] {
    const width = rows.reduce(
        (longest, row) => Math.max(longest, row.length),
        0,
    );

    return Array.from({ length: width }, (_, index) =>
        rows.map((row) => row[index]),
    );
}

/** How many tuples `zipRows` builds for `mode`. Throws for a length mismatch in `"strict"` mode. */
function countTuples({
    functionName,
    arrays,
    mode,
}: {
    functionName: string;
    arrays: readonly (readonly unknown[])[];
    mode: ZipModeType;
}): number {
    if (arrays.length === 0) return 0;

    const lengths = arrays.map((array) => array.length);
    if (mode === "strict") {
        const mismatch = lengths.findIndex((length) => length !== lengths[0]);
        if (mismatch !== -1) {
            throw new RangeError(
                `${functionName}: arrays must have the same length when mode is "strict", but array ${mismatch} has length ${lengths[mismatch]} and array 0 has length ${lengths[0]}`,
            );
        }
    }

    // Not Math.min(...lengths): spreading many arrays overflows the stack.
    return mode === "shortest"
        ? lengths.reduce((shortest, length) => Math.min(shortest, length))
        : lengths.reduce((longest, length) => Math.max(longest, length));
}
