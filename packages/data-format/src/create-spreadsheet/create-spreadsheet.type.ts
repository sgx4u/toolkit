import type { SpreadsheetValueType } from "../types/spreadsheet.type.js";

/** A value to write into one cell. `null` and `undefined` write no cell. */
export type SpreadsheetCellType = SpreadsheetValueType | undefined;

/** How one column is written. */
export type SpreadsheetColumnType = {
    /**
     * The text of the column in the header row, at most 32,767 characters.
     *
     * @defaultValue the `key` for records, an empty cell for rows
     */
    header?: string;
    /**
     * The width in characters, above 0 and at most 255.
     *
     * @defaultValue fitted to the header and the first 1,000 rows
     */
    width?: number;
    /**
     * An Excel format code, such as `"#,##0.00"`, for the numbers of the
     * column, and for its dates when it is a date or time format. At most 255
     * characters and 4 sections, with text in quotes, as in `0" kg"`; letters
     * that are not format codes are not taken without them.
     *
     * @defaultValue `General` for numbers, `yyyy-mm-dd` for a `Date` at UTC
     * midnight and `yyyy-mm-dd hh:mm:ss` for any other
     */
    numberFormat?: string;
};

/** How the header row of a sheet looks. */
export type SpreadsheetHeaderStyleType = {
    /**
     * Whether the header is bold.
     *
     * @defaultValue true
     */
    isBold?: boolean;
    /**
     * The colour of the text, as `#RRGGBB`.
     *
     * @defaultValue the colour of the spreadsheet app
     */
    textColor?: string;
    /**
     * The fill colour of the header cells, as `#RRGGBB`.
     *
     * @defaultValue no fill
     */
    backgroundColor?: string;
    /**
     * Whether the header stays in view while the rows scroll.
     *
     * @defaultValue false
     */
    isFrozen?: boolean;
};

/**
 * One sheet to write: its values as `rows` of cells, or as `records` with the
 * same keys.
 */
export type CreateSpreadsheetSheetType = {
    /**
     * The name on the tab: 1 to 31 characters without `/ \ ? * : [ ]`, the
     * control characters U+0000 to U+001F, U+FFFE, U+FFFF or a lone surrogate,
     * not starting or ending with `'`, not `History`, and not used by another
     * sheet in any case. Excel also takes some letters for two, so `ß` is the
     * same as `ss` and `æ` as `ae`, and passes over invisible characters such
     * as a soft hyphen, though not a zero width space. `createSheetNames`
     * turns any texts into such names.
     */
    name: string;
    /** The style of the header row. It has no effect without a header. */
    headerStyle?: SpreadsheetHeaderStyleType;
} & (
    | {
          /** The cells, row by row from row 1, or from row 2 under a header. */
          rows: readonly (readonly SpreadsheetCellType[])[];
          /**
           * The columns from column A. A header row is written when one of
           * them has a `header`.
           */
          columns?: readonly SpreadsheetColumnType[];
      }
    | {
          /**
           * One object per row. Only its own keys are read. TypeScript does not
           * take an array typed with an `interface`, which has no index
           * signature; pass `items.map((item) => ({ ...item }))`.
           */
          records: readonly Readonly<Record<string, SpreadsheetCellType>>[];
          /**
           * The columns to write, in order, each with the `key` it reads. A
           * header row is always written.
           *
           * @defaultValue every key of the records, taken record by record in
           * the order of `Object.keys`, which puts the whole-number keys of a
           * record, such as years, first from the lowest; a key seen in an
           * earlier record keeps its place
           */
          columns?: readonly (SpreadsheetColumnType & { key: string })[];
      }
);

/** The arguments of `createSpreadsheet`. */
export type CreateSpreadsheetArgumentsType = {
    /** The sheets in the order of their tabs, at least one. */
    sheets: readonly CreateSpreadsheetSheetType[];
};
