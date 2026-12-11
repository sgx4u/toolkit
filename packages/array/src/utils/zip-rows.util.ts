import type { ZipModeType } from "../zip/zip.type.js";
import { readItem } from "./array.util.js";

/** The modes `zip` and `zipWith` accept. */
export const zipModes = ["longest", "shortest", "strict"] as const;

/**
 * Reads one tuple per index, as many as `mode` keeps.
 *
 * @param functionName - The caller, named in the `"strict"` error.
 * @param fillValue - Value used when an array has no item at that index.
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
    const width = tupleCount({ functionName, arrays, mode });
    const rows: unknown[][] = [];
    for (let column = 0; column < width; column += 1) {
        const row: unknown[] = [];
        for (const array of arrays) {
            row.push(
                column < array.length
                    ? readItem({ array, index: column })
                    : fillValue,
            );
        }

        rows.push(row);
    }

    return rows;
}

/**
 * How many tuples `mode` keeps.
 *
 * @throws {@link RangeError} When `mode` is `"strict"` and the lengths differ.
 */
function tupleCount({
    functionName,
    arrays,
    mode,
}: {
    functionName: string;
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
            `${functionName}: expected "arrays" to have the same length when "mode" is "strict", but received ${lengths}.`,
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
