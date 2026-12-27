import type { IterateeType } from "../types/iteratee.type.js";

export type PivotRowsArgumentsType<Item, Row, Column, Value, Cell = Value> = {
    /** Items to arrange. The array is not mutated. */
    array: readonly Item[];
    /** Property key or function that reads the row an item belongs to. */
    row: IterateeType<Item, Row>;
    /** Property key or function that reads the column an item belongs to. */
    column: IterateeType<Item, Column>;
    /** Property key or function that reads the value an item puts in its cell. */
    value: IterateeType<Item, Value>;
    /**
     * Turns the values of one cell, in input order, into what the cell holds.
     * It runs once for each cell that has a value. Omit it when no two items
     * share a row and a column: two that do throw.
     */
    aggregate?: (values: Value[]) => Cell;
};

/** A table with one row for each row key and one column for each column key. */
export type PivotTableType<Row, Column, Cell> = {
    /** The column keys, in first-seen order. */
    columns: Column[];
    /** The rows, in first-seen order of their keys. */
    rows: PivotTableRowType<Row, Cell>[];
};

/** One row of a pivot table. */
export type PivotTableRowType<Row, Cell> = {
    /** The row key. */
    key: Row;
    /**
     * One cell for each entry of `columns`, at the same index. A cell with no
     * item is `undefined`.
     */
    values: (Cell | undefined)[];
};
