/** One column an import expects. */
export type CsvHeaderColumnType = {
    /** The name the column has in the result. */
    name: string;
    /** Other headers that mean this column, such as `"e-mail address"`. */
    aliases?: readonly string[];
    /**
     * Whether the file must have the column.
     *
     * @defaultValue false
     */
    isRequired?: boolean;
};

/** The arguments of `matchCsvHeader`. */
export type MatchCsvHeaderArgumentsType = {
    /** The first row of the file. */
    header: readonly string[];
    /** The columns the import expects. */
    columns: readonly CsvHeaderColumnType[];
};

/** A cell of the header and its place, from 0. */
export type CsvHeaderCellType = {
    /** The cell as the file has it. */
    header: string;
    /** Its index in a row. */
    index: number;
};

/** Where each expected column is in the file. */
export type CsvHeaderMatchType = {
    /** The index in a row of each column that was found, by its name. */
    indexes: Record<string, number>;
    /** Names of required columns that were not found. */
    missing: string[];
    /** Header cells that match no column. */
    unknown: CsvHeaderCellType[];
    /** Header cells for a column that an earlier cell already is. */
    duplicates: (CsvHeaderCellType & { name: string })[];
};
