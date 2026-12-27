import { describe, expect, it } from "vitest";
import { convertRowsToRecords } from "./convert-rows-to-records.js";

describe("convertRowsToRecords", () => {
    it("keys each row by the header and skips blank rows", () => {
        expect(
            convertRowsToRecords({
                rows: [["Name", "Age"], ["Ada", 36], [], [null, ""], ["Bo"]],
            }),
        ).toEqual([
            { Name: "Ada", Age: 36 },
            { Name: "Bo", Age: null },
        ]);
    });

    it("keeps blank rows as null records with keepBlankRows", () => {
        const rows = [
            ["Report"],
            ["Name", null, "Age"],
            ["Ada", "x", 36],
            [],
            ["", null, ""],
            [null, "note"],
            ["Bo"],
            [],
        ];
        const blank = { Name: null, Age: null };

        expect(
            convertRowsToRecords({
                rows,
                headerIndex: 1,
                keepBlankRows: true,
            }),
        ).toEqual([
            { Name: "Ada", Age: 36 },
            blank,
            blank,
            blank,
            { Name: "Bo", Age: null },
            blank,
        ]);
    });

    it("counts kept blank rows towards maximumCells", () => {
        const rows = [["a", "b"], [1], [], [2]];

        expect(
            convertRowsToRecords({
                rows,
                keepBlankRows: true,
                maximumCells: 6,
            }),
        ).toHaveLength(3);
        expect(() =>
            convertRowsToRecords({
                rows,
                keepBlankRows: true,
                maximumCells: 5,
            }),
        ).toThrow("rows must be at most 5 values");
    });

    it("starts at the header row asked for", () => {
        const rows = [["Report"], ["Id"], [7]];

        expect(convertRowsToRecords({ rows, headerIndex: 1 })).toEqual([
            { Id: 7 },
        ]);
        expect(convertRowsToRecords({ rows, headerIndex: 9 })).toEqual([]);
        expect(convertRowsToRecords({ rows: [] })).toEqual([]);
    });

    it("writes header cells as trimmed text and leaves empty ones out", () => {
        const rows = [
            [" a ", null, "  ", 2, true, new Date("2026-03-01T00:00:00Z")],
            [1, 2, 3, 4, 5, 6],
        ];

        expect(convertRowsToRecords({ rows })).toEqual([
            { a: 1, "2": 4, true: 5, "2026-03-01T00:00:00.000Z": 6 },
        ]);
    });

    it("lets the later of two headers win and keeps __proto__ a key", () => {
        const [record] = convertRowsToRecords({
            rows: [
                ["a", "__proto__", "a"],
                [1, 2, 3],
            ],
        });

        expect(Object.entries(record ?? {})).toEqual([
            ["a", 3],
            ["__proto__", 2],
        ]);
    });

    it("skips a row with a value only in a column without a header", () => {
        expect(
            convertRowsToRecords({
                rows: [
                    ["a", null],
                    [null, 1],
                ],
            }),
        ).toEqual([]);
    });

    it.each([-1, 0.5, Number.NaN])("throws for headerIndex %d", (index) => {
        expect(() =>
            convertRowsToRecords({ rows: [], headerIndex: index }),
        ).toThrow(
            `convertRowsToRecords: headerIndex must be a whole number from 0, received ${index}`,
        );
    });

    it("allows as many values as maximumCells, blank rows not counted", () => {
        const rows = [["a", "b"], [1], [], [null, ""], [2]];
        const records = [
            { a: 1, b: null },
            { a: 2, b: null },
        ];

        expect(convertRowsToRecords({ rows, maximumCells: 4 })).toEqual(
            records,
        );
        expect(convertRowsToRecords({ rows, maximumCells: Infinity })).toEqual(
            records,
        );
        expect(() => convertRowsToRecords({ rows, maximumCells: 3 })).toThrow(
            new RangeError(
                "convertRowsToRecords: rows must be at most 3 values as records (maximumCells), received more",
            ),
        );
    });

    it("refuses a long header over many short rows by default", () => {
        const header = Array.from({ length: 16_384 }, (_, index) => `${index}`);
        const rows = [header, ...Array.from({ length: 20_000 }, () => [1])];

        expect(() => convertRowsToRecords({ rows })).toThrow(
            "rows must be at most 10000000 values",
        );
    });

    it("skips a million blank rows under a long header in time", () => {
        const header = Array.from({ length: 16_384 }, (_, index) => `${index}`);
        const rows = [header, ...Array.from({ length: 1_000_000 }, () => [])];
        const started = performance.now();

        expect(convertRowsToRecords({ rows })).toEqual([]);
        expect(performance.now() - started).toBeLessThan(5000);
    });

    it.each([0, -1, 1.5, Number.NaN])("throws for maximumCells %d", (cells) => {
        expect(() =>
            convertRowsToRecords({ rows: [], maximumCells: cells }),
        ).toThrow(
            `convertRowsToRecords: maximumCells must be a positive integer or Infinity, received ${cells}`,
        );
    });
});
