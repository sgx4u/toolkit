import {
    maximumColumns,
    maximumRows,
} from "../constants/spreadsheet.constant.js";
import { toColumnName } from "../utils/column-name.util.js";
import type { FormatCellReferenceArgumentsType } from "./format-cell-reference.type.js";

/**
 * Writes the reference of a cell, such as `C7`, from its row and column counted
 * from 0.
 *
 * Both count from 0 as the indexes of `rows` do, so `rows[6][2]` of a sheet is
 * `C7`. The column letters run from `A` to `Z`, then `AA`, up to `XFD`. The
 * reference has no sheet name and no `$`.
 *
 * @throws {@link RangeError} When `row` is not a whole number from 0 to
 * 1,048,575, or `column` is not one from 0 to 16,383.
 *
 * @example
 * formatCellReference({ row: 6, column: 2 });
 * // "C7"
 *
 * @example
 * formatCellReference({ row: 0, column: 26 });
 * // "AA1"
 *
 * @see {@link parseCellReference} Reads a reference.
 * @see {@link readSpreadsheet} Gives the rows of a file.
 */
export function formatCellReference({
    row,
    column,
}: FormatCellReferenceArgumentsType): string {
    assertPosition("row", row, maximumRows);
    assertPosition("column", column, maximumColumns);

    return `${toColumnName(column)}${row + 1}`;
}

/** Refuses a position that a sheet does not have. */
function assertPosition(name: string, value: number, count: number): void {
    if (Number.isInteger(value) && value >= 0 && value < count) return;
    throw new RangeError(
        `formatCellReference: ${name} must be a whole number from 0 to ${count - 1}, received ${value}`,
    );
}
