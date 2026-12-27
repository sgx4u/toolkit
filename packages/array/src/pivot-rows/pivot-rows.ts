import type {
    PivotRowsArgumentsType,
    PivotTableType,
} from "./pivot-rows.type.js";
import { resolveIteratee } from "../utils/iteratee.util.js";
import { assertResultCount } from "../utils/result-limit.util.js";

/**
 * Turns a list of records into a table with one row for each `row` key and one
 * column for each `column` key.
 *
 * Use it for a report, a stacked chart or a permission grid. Rows and columns
 * come in first-seen order, and keys compare with SameValueZero. When several
 * items share a cell, `aggregate` turns their values into one; without it they
 * throw, because keeping one of them would hide the others. An empty array
 * gives `{ columns: [], rows: [] }`. The input is not mutated.
 *
 * @returns The column keys, and rows whose `values` line up with them. A cell
 * with no item is `undefined`.
 * @throws {@link RangeError} When two items share a row and a column and `aggregate` is omitted, or when the table would hold more than 1,000,000 cells.
 * @example
 * pivotRows({
 *     array: [
 *         { month: "Jan", product: "Tea", sold: 2 },
 *         { month: "Jan", product: "Tea", sold: 3 },
 *         { month: "Feb", product: "Milk", sold: 7 },
 *     ],
 *     row: (sale) => sale.month,
 *     column: (sale) => sale.product,
 *     value: (sale) => sale.sold,
 *     aggregate: (values) => values.reduce((sum, value) => sum + value, 0),
 * })
 * // {
 * //     columns: ["Tea", "Milk"],
 * //     rows: [
 * //         { key: "Jan", values: [5, undefined] },
 * //         { key: "Feb", values: [undefined, 7] },
 * //     ],
 * // }
 * @see {@link groupByKeys} Nests the items themselves by several keys.
 */
export function pivotRows<Item, Row, Column, Value>(
    pivotRowsArguments: Omit<
        PivotRowsArgumentsType<Item, Row, Column, Value>,
        "aggregate"
    > & { aggregate?: never },
): PivotTableType<Row, Column, Value>;
export function pivotRows<Item, Row, Column, Value, Cell>(
    pivotRowsArguments: PivotRowsArgumentsType<Item, Row, Column, Value, Cell> &
        Required<
            Pick<
                PivotRowsArgumentsType<Item, Row, Column, Value, Cell>,
                "aggregate"
            >
        >,
): PivotTableType<Row, Column, Cell>;
export function pivotRows<Item, Row, Column, Value, Cell>(
    pivotRowsArguments: PivotRowsArgumentsType<Item, Row, Column, Value, Cell>,
): PivotTableType<Row, Column, Value | Cell>;
export function pivotRows<Item, Row, Column, Value, Cell>({
    array,
    row,
    column,
    value,
    aggregate,
}: PivotRowsArgumentsType<Item, Row, Column, Value, Cell>): PivotTableType<
    Row,
    Column,
    Value | Cell
> {
    const readRow = resolveIteratee(row);
    const readColumn = resolveIteratee(column);
    const readValue = resolveIteratee(value);
    const columnPlaces = new Map<Column, number>();
    const cellsByRow = new Map<Row, Map<number, Value[]>>();

    array.forEach((item, index) => {
        const columnKey = readColumn(item, index, array);
        const rowKey = readRow(item, index, array);
        const place = columnPlaces.get(columnKey) ?? columnPlaces.size;
        columnPlaces.set(columnKey, place);
        const cells = cellsByRow.get(rowKey) ?? new Map<number, Value[]>();
        cellsByRow.set(rowKey, cells);

        const values = cells.get(place);
        if (values === undefined) {
            cells.set(place, [readValue(item, index, array)]);
        } else if (aggregate === undefined) {
            throw new RangeError(
                `pivotRows: aggregate must be passed when items share a row and a column, received row ${String(rowKey)} and column ${String(columnKey)} twice`,
            );
        } else {
            values.push(readValue(item, index, array));
        }
    });

    const columns = [...columnPlaces.keys()];
    assertResultCount({
        functionName: "pivotRows",
        count: columns.length * cellsByRow.size,
    });

    return {
        columns,
        rows: [...cellsByRow].map(([key, cells]) => ({
            key,
            values: columns.map((_, place) => {
                const values = cells.get(place);
                if (values === undefined) return undefined;

                return aggregate === undefined ? values[0] : aggregate(values);
            }),
        })),
    };
}
