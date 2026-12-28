import {
    maximumColumns,
    maximumRows,
} from "../constants/spreadsheet.constant.js";
import type { CellPositionType } from "./parse-cell-reference.type.js";

/**
 * Reads the reference of a cell, such as `C7`, as its row and column counted
 * from 0.
 *
 * Both count from 0 as the indexes of `rows` do, so the cell `C7` of a sheet is
 * `rows[6][2]`. The letters may be in either case, and a `$` before the column or
 * the row is accepted. Any other text gives `undefined`: a range such as
 * `A1:C7`, a sheet name, spaces, or a cell past `XFD1048576`, the last one of a
 * sheet. Nothing throws.
 *
 * @example
 * parseCellReference("C7");
 * // { row: 6, column: 2 }
 *
 * @example
 * parseCellReference("$aa$1");
 * // { row: 0, column: 26 }
 *
 * @example
 * parseCellReference("A1:C7");
 * // undefined
 *
 * @see {@link formatCellReference} Writes a reference.
 * @see {@link readSpreadsheet} Gives the rows of a file.
 */
export function parseCellReference(
    reference: string,
): CellPositionType | undefined {
    const match = /^\$?([a-z]{1,3})\$?([1-9]\d{0,6})$/i.exec(reference);
    if (match === null) return undefined;

    const row = Number(match[2]) - 1;
    const column = toColumnIndex(match[1]!);
    if (row >= maximumRows || column >= maximumColumns) return undefined;

    return { row, column };
}

/** The column counted from 0 that letters such as `A` or `AB` name. */
function toColumnIndex(letters: string): number {
    let count = 0;
    for (const letter of letters.toUpperCase()) {
        count = count * 26 + letter.charCodeAt(0) - 64;
    }

    return count - 1;
}
