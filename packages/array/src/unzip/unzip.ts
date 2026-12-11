import { rowsToColumns } from "../utils/columns.util.js";

/**
 * Turns an array of tuples into columns.
 *
 * This is the inverse of `zip` for rows of equal length. The result length
 * is the longest tuple. A slot that is not an array counts as an empty row.
 * Shorter rows leave `undefined` in the missing cells. The input is not
 * mutated. A non-array returns `undefined`.
 */
export function unzip(array: readonly unknown[]): unknown[][];
export function unzip(
    array: null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function unzip(array: object): unknown[][] | undefined;
export function unzip(array: unknown): unknown[][] | undefined {
    if (!Array.isArray(array)) return undefined;

    return rowsToColumns(array);
}
