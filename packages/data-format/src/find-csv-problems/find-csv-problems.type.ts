/** The arguments of `findCsvProblems`. */
export type FindCsvProblemsArgumentsType = {
    /** CSV text whose first row is the header. */
    text: string;
    /**
     * The field separator. An empty text, or one with a quote or a line
     * break, is treated as `","`.
     *
     * @defaultValue `","`
     */
    delimiter?: string;
    /**
     * Whether a line that holds nothing is passed over, so the first other line
     * is the header, as `parseCsv` reads it with the same option. Such a line
     * still counts in `line` and `row`. A line of `""` holds an empty value, so
     * it is not passed over.
     *
     * @defaultValue false
     */
    skipBlankLines?: boolean;
};

/** One thing to fix in a CSV file. */
export type CsvProblemType = {
    /** The line of the file, from 1, as a text editor counts it. */
    line: number;
    /**
     * The row, from 1 for the first of the file, as a spreadsheet counts it. A quoted
     * line break makes it lower than `line`.
     */
    row: number;
    /** The cell in the row, from 1. */
    column: number;
} & (
    | {
          /**
           * A row with fewer or more cells than the header. `column` is the
           * first cell that is missing or extra.
           */
          type: "missing-cells" | "extra-cells";
          /** Cells the row has. */
          cellCount: number;
          /** Cells the header has. */
          expectedCellCount: number;
      }
    | {
          /**
           * `"unclosed-quote"`: a quoted cell has no closing quote, and
           * `line` is where it opens. `"text-after-quote"`: text follows a
           * closing quote. `"empty-header"` and `"duplicate-header"`: a
           * header cell is blank, or repeats an earlier one.
           */
          type:
              | "unclosed-quote"
              | "text-after-quote"
              | "empty-header"
              | "duplicate-header";
      }
);
