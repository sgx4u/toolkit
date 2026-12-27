import type { UnzipWithArgumentsType } from "./unzip-with.type.js";
import { rowsToColumns } from "../utils/zip.util.js";

/**
 * Turns rows into columns and combines each column with `combine`.
 *
 * `combine` is called once per column with the column as one array, not as
 * separate arguments, so many rows are safe, and with the column's index. There
 * are as many columns as the longest row, and a shorter row leaves `undefined`
 * in its missing cells. No rows give `[]` and never call `combine`. The input
 * is not mutated, and there is no size limit.
 *
 * @example
 * unzipWith({ rows: [[1, 2], [3, 4]], combine: (column) => column.length }) // [2, 2]
 * @see {@link unzip} Returns the columns without combining them.
 */
export function unzipWith<Item, Result>({
    rows,
    combine,
}: UnzipWithArgumentsType<Item, Result>): Result[] {
    return rowsToColumns(rows).map((column, index) => combine(column, index));
}
