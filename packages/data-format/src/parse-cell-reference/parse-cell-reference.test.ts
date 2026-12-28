import { describe, expect, it } from "vitest";
import { maximumColumns } from "../constants/spreadsheet.constant.js";
import { formatCellReference } from "../format-cell-reference/format-cell-reference.js";
import { parseCellReference } from "./parse-cell-reference.js";

describe("parseCellReference", () => {
    it.each([
        ["A1", 0, 0],
        ["C7", 6, 2],
        ["c7", 6, 2],
        ["$C$7", 6, 2],
        ["$C7", 6, 2],
        ["C$7", 6, 2],
        ["AA1", 0, 26],
        ["XFD1048576", 1_048_575, 16_383],
    ])("reads %s as row %d, column %d", (reference, row, column) => {
        expect(parseCellReference(reference)).toEqual({ row, column });
    });

    it.each([
        "",
        "C",
        "7",
        "7C",
        "C0",
        "C07",
        "C-7",
        "C7.5",
        " C7",
        "C7\n",
        "$$C7",
        "C7$",
        "A1:C7",
        "Sheet1!C7",
        "XFE1",
        "A1048577",
        "AAAA1",
    ])("gives undefined for %j", (reference) => {
        expect(parseCellReference(reference)).toBeUndefined();
    });

    it("reads back every column that formatCellReference writes", () => {
        for (let column = 0; column < maximumColumns; column += 1) {
            const position = { row: column, column };
            expect(parseCellReference(formatCellReference(position))).toEqual(
                position,
            );
        }
    });
});
