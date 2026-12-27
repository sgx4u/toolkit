import { describe, expect, it } from "vitest";
import { pivotRows } from "./pivot-rows.js";
import type { PivotTableType } from "./pivot-rows.type.js";

const sales = [
    { month: "Jan", product: "Tea", sold: 2 },
    { month: "Jan", product: "Milk", sold: 4 },
    { month: "Feb", product: "Tea", sold: 7 },
    { month: "Mar", product: "Rice", sold: 1 },
];

/** Adds the values of one cell. */
const sum = (values: number[]): number =>
    values.reduce((total, value) => total + value, 0);

describe("pivotRows", () => {
    it("lines up the cells with the columns, in first-seen order", () => {
        expect(
            pivotRows({
                array: sales,
                row: (sale) => sale.month,
                column: (sale) => sale.product,
                value: (sale) => sale.sold,
            }),
        ).toEqual({
            columns: ["Tea", "Milk", "Rice"],
            rows: [
                { key: "Jan", values: [2, 4, undefined] },
                { key: "Feb", values: [7, undefined, undefined] },
                { key: "Mar", values: [undefined, undefined, 1] },
            ],
        });
    });

    it("reads rows, columns and values by property key", () => {
        expect(
            pivotRows({
                array: sales.slice(0, 1),
                row: "month",
                column: "product",
                value: "sold",
            }),
        ).toEqual({ columns: ["Tea"], rows: [{ key: "Jan", values: [2] }] });
    });

    it("gives aggregate the values of a cell in input order", () => {
        const table = pivotRows({
            array: [
                { user: 1, day: "a", hours: 3 },
                { user: 2, day: "a", hours: 1 },
                { user: 1, day: "a", hours: 5 },
            ],
            row: (entry) => entry.user,
            column: (entry) => entry.day,
            value: (entry) => entry.hours,
            aggregate: (values) => values.join("+"),
        });

        expect(table.rows).toEqual([
            { key: 1, values: ["3+5"] },
            { key: 2, values: ["1"] },
        ]);
    });

    it("runs aggregate for a cell with one value and not for an empty one", () => {
        const table = pivotRows({
            array: sales,
            row: (sale) => sale.month,
            column: (sale) => sale.product,
            value: (sale) => sale.sold,
            aggregate: (values) => sum(values) * 10,
        });

        expect(table.rows[0]).toEqual({
            key: "Jan",
            values: [20, 40, undefined],
        });
    });

    it("throws when items share a cell without aggregate", () => {
        expect(() =>
            pivotRows({
                array: [...sales, { month: "Jan", product: "Tea", sold: 9 }],
                row: "month",
                column: "product",
                value: "sold",
            }),
        ).toThrow(
            new RangeError(
                "pivotRows: aggregate must be passed when items share a row and a column, received row Jan and column Tea twice",
            ),
        );
    });

    it("throws before it builds more than 1,000,000 cells", () => {
        const array = Array.from({ length: 1001 }, (_, index) => index);

        expect(() =>
            pivotRows({
                array,
                row: (item) => item,
                column: (item) => item,
                value: (item) => item,
            }),
        ).toThrow(
            new RangeError(
                "pivotRows: the call would create more than 1000000 items",
            ),
        );
    });

    it("keeps keys of different kinds apart", () => {
        expect(
            pivotRows({
                array: [1, "1", null],
                row: () => "all",
                column: (item) => item,
                value: () => true,
            }).columns,
        ).toEqual([1, "1", null]);
    });

    it("returns an empty table for an empty array", () => {
        expect(
            pivotRows({ array: [], row: "a", column: "b", value: "c" }),
        ).toEqual({ columns: [], rows: [] });
    });

    it("types a cell as the value when there is no aggregate", () => {
        const people = [{ team: "a", role: "lead", name: "Ada" }];
        const options = {
            array: people,
            row: (person: { team: string }) => person.team,
            column: (person: { role: string }) => person.role,
            value: (person: { name: string }) => person.name,
        };
        const table: PivotTableType<string, string, string> =
            pivotRows(options);
        // @ts-expect-error a cell holds a name, not a number
        const wrong: PivotTableType<string, string, number> =
            pivotRows(options);

        expect(table).toEqual(wrong);
    });
});
