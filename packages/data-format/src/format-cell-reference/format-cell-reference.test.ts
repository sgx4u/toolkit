import { describe, expect, it } from "vitest";
import { formatCellReference } from "./format-cell-reference.js";

describe("formatCellReference", () => {
    it.each([
        [0, 0, "A1"],
        [6, 2, "C7"],
        [0, 25, "Z1"],
        [0, 26, "AA1"],
        [0, 51, "AZ1"],
        [0, 52, "BA1"],
        [0, 701, "ZZ1"],
        [0, 702, "AAA1"],
        [1_048_575, 16_383, "XFD1048576"],
    ])("writes row %d, column %d as %s", (row, column, reference) => {
        expect(formatCellReference({ row, column })).toBe(reference);
    });

    it.each([-1, 0.5, Number.NaN, 1_048_576])("throws for row %d", (row) => {
        expect(() => formatCellReference({ row, column: 0 })).toThrow(
            new RangeError(
                `formatCellReference: row must be a whole number from 0 to 1048575, received ${row}`,
            ),
        );
    });

    it.each([-1, 1.5, Number.POSITIVE_INFINITY, 16_384])(
        "throws for column %d",
        (column) => {
            expect(() => formatCellReference({ row: 0, column })).toThrow(
                new RangeError(
                    `formatCellReference: column must be a whole number from 0 to 16383, received ${column}`,
                ),
            );
        },
    );
});
