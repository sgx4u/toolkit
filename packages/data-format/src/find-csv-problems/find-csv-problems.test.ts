import { describe, expect, it } from "vitest";
import { findCsvProblems } from "./find-csv-problems.js";

describe("findCsvProblems", () => {
    it("finds nothing in a good file or in empty text", () => {
        expect(findCsvProblems('\uFEFFa,b\r\n1,"x\ny"\r\n\r\n2,\r\n')).toEqual(
            [],
        );
        expect(findCsvProblems("")).toEqual([]);
    });

    it("counts lines and rows apart after a quoted line break", () => {
        expect(findCsvProblems('a,b\n1,"x\r\ny"\n1,2,3\n')).toEqual([
            {
                type: "extra-cells",
                line: 4,
                row: 3,
                column: 3,
                cellCount: 3,
                expectedCellCount: 2,
            },
        ]);
    });

    it("reports header names", () => {
        expect(findCsvProblems({ text: "a; ;a", delimiter: ";" })).toEqual([
            { type: "empty-header", line: 1, row: 1, column: 2 },
            { type: "duplicate-header", line: 1, row: 1, column: 3 },
        ]);
    });

    it("takes the first line that is not blank as the header with skipBlankLines", () => {
        const text = "\n\r\nname,city,name\n\nAda,London\n";

        expect(findCsvProblems({ text, skipBlankLines: true })).toEqual([
            { type: "duplicate-header", line: 3, row: 3, column: 3 },
            {
                type: "missing-cells",
                line: 5,
                row: 5,
                column: 3,
                cellCount: 2,
                expectedCellCount: 3,
            },
        ]);
        expect(findCsvProblems(text)[0]).toEqual({
            type: "empty-header",
            line: 1,
            row: 1,
            column: 1,
        });
        expect(
            findCsvProblems({ text: '""\na', skipBlankLines: true }),
        ).toEqual([{ type: "empty-header", line: 1, row: 1, column: 1 }]);
    });

    it("reports an unclosed quote once, where it opens", () => {
        expect(findCsvProblems('a,b,c\n1,2,3\n4,"five\n6,7,8\n')).toEqual([
            { type: "unclosed-quote", line: 3, row: 3, column: 2 },
        ]);
    });

    it("keeps the order of the cells", () => {
        expect(
            findCsvProblems('a,b\n"1"x,2,"3"y').map((problem) => [
                problem.type,
                problem.column,
            ]),
        ).toEqual([
            ["text-after-quote", 1],
            ["text-after-quote", 3],
            ["extra-cells", 3],
        ]);
    });
});
