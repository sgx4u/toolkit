/**
 * How `castCsvValues` reads a column. `"auto"` turns a cell into a value only
 * when its text clearly is one, and `"text"` keeps it as it is.
 */
export type CsvColumnTypeType = "auto" | "text" | "number" | "boolean" | "date";

/** A cell after `castCsvValues`. */
export type CsvCastValueType = string | number | boolean | Date | null;

/** The arguments of `castCsvValues`. */
export type CastCsvValuesArgumentsType = {
    /** Records of text cells, such as `parseCsv` gives with `header`. */
    records: readonly Readonly<Record<string, string>>[];
    /**
     * How to read a column, by its name.
     *
     * @defaultValue `"auto"` for every column not named
     */
    columns?: Readonly<Record<string, CsvColumnTypeType>>;
};
