import type { ZipModeType, ZipArgumentsType } from "./zip.type.js";
import { readItem } from "../utils/array.util.js";
import { assertChoice } from "../utils/errors.util.js";
import {
    readArrayList,
    readArgumentRecord,
} from "../utils/argument-record.util.js";

const zipModes = ["longest", "shortest", "strict"] as const;

/**
 * Builds tuples from the items at the same index in each array.
 *
 * `"longest"` is the default. A missing entry is `fillValue`, which
 * defaults to `undefined`. `"shortest"` stops at the shortest array.
 * `"strict"` throws when the lengths differ. An empty list returns `[]`.
 * A slot that is not an array makes the call return `undefined`. An
 * unknown `mode` throws before the list is read.
 *
 * @throws {@link RangeError} When `mode` is not `"longest"`, `"shortest"`, or `"strict"`, or when `mode` is `"strict"` and the lengths differ.
 */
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
        readArgumentRecord<ZipArgumentsType<unknown>>(zipArguments);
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
    const width = tupleCount({ arrays, mode });
    return zipRows({ arrays, width, fillValue: resolved.fillValue });
}

/**
 * How many tuples `mode` keeps.
 *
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
            `zip: expected "arrays" to have the same length when "mode" is "strict", but received ${lengths}.`,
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

/**
 * Reads one tuple per index up to `width`.
 *
 * @param fillValue - Value used when an array has no item at that index.
 */
function zipRows({
    arrays,
    width,
    fillValue,
}: {
    arrays: readonly (readonly unknown[])[];
    width: number;
    fillValue: unknown;
}): unknown[][] {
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
