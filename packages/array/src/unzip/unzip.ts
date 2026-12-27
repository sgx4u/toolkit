import { rowsToColumns } from "../utils/zip.util.js";

/**
 * Turns an array of rows into columns.
 *
 * It is the inverse of `zip` for rows of equal length. There are as many
 * columns as the longest row, and a shorter row leaves `undefined` in its
 * missing cells. No rows, or only empty rows, give `[]`. Each column is a new
 * array and the input is not mutated. Pass the array of rows itself, not an
 * arguments object.
 *
 * @example
 * unzip([[1, "a"], [2, "b"]]) // [[1, 2], ["a", "b"]]
 * unzip([[1, 2], [3]]) // [[1, 3], [2, undefined]]
 * @see {@link zip} Turns columns into rows.
 * @see {@link unzipWith} Combines each column with a function.
 */
export function unzip<Item>(
    rows: readonly (readonly Item[])[],
): (Item | undefined)[][] {
    return rowsToColumns(rows);
}
