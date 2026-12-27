import type { SpreadsheetValueType } from "../types/spreadsheet.type.js";

/** The arguments of `convertRowsToRecords`. */
export type ConvertRowsToRecordsArgumentsType = {
    /** The rows of a sheet, such as `rows` from `readSpreadsheet`. */
    rows: readonly (readonly SpreadsheetValueType[])[];
    /**
     * The position in `rows` of the header row, a whole number from 0. The
     * rows above it are skipped.
     *
     * @defaultValue 0
     */
    headerIndex?: number;
    /**
     * The most values the records may hold together, which is the records times
     * their keys, the `null` ones and the kept blank rows too. A positive
     * integer, or `Infinity` for no limit.
     *
     * @defaultValue 10_000_000
     */
    maximumCells?: number;
    /**
     * Whether a blank row, one with nothing but `null` and `""` in the columns
     * of the header, gives a record of `null` values, so that the position of a
     * record tells its row. Drop those records before checking the others.
     *
     * @defaultValue false
     */
    keepBlankRows?: boolean;
};
