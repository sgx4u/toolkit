import type { SpreadsheetValueType } from "../types/spreadsheet.type.js";

/** The arguments of `readSpreadsheet`. */
export type ReadSpreadsheetArgumentsType = {
    /** The whole file. */
    bytes: Uint8Array;
    /**
     * Says which worksheets to read, by name and by position among the
     * worksheets, from 0. A worksheet left out is not unpacked and is not in
     * the result.
     *
     * @defaultValue every worksheet is read
     */
    filter?: (name: string, index: number) => boolean;
    /**
     * The most bytes the parts that are read may hold together once unpacked,
     * a whole number from 1 to 500,000,000.
     *
     * @defaultValue 200_000_000
     */
    maximumSize?: number;
    /**
     * The most cells the result may hold, over all worksheets: each row counts
     * once, and so does every position in it up to its last value. A positive
     * integer or `Infinity`.
     *
     * @defaultValue 5_000_000
     */
    maximumCells?: number;
};

/** One worksheet of a file. */
export type SpreadsheetSheetType = {
    /** The name on the tab of the worksheet. */
    name: string;
    /** Whether the worksheet is hidden. */
    isHidden: boolean;
    /**
     * The rows from row 1 to the last row with a value. A row holds its cells
     * from column A to its last value, so rows can differ in length.
     */
    rows: SpreadsheetValueType[][];
    /** Whether a formula has no stored result, so that its cell is `null`. */
    hasUncalculatedCells: boolean;
};

/** What `readSpreadsheet` gives: the worksheets, or why the file is refused. */
export type ReadSpreadsheetResultType =
    | {
          /** The file was read. */
          isValid: true;
          /** The worksheets, in the order of their tabs. */
          sheets: SpreadsheetSheetType[];
      }
    | {
          /** The file is refused and no worksheet is given. */
          isValid: false;
          /**
           * `"damaged"`: a broken ZIP or XML, an unsafe path, a missing part,
           * or a value or position the format does not allow. `"tooLarge"`:
           * more than a limit allows. `"encrypted"`: the file needs a
           * password. `"unsupported"`: not an `.xlsx` file, such as `.xls`,
           * `.xlsb`, `.ods`, CSV or ZIP64.
           */
          reason: "damaged" | "tooLarge" | "encrypted" | "unsupported";
      };
