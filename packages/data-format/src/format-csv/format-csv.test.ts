import { describe, expect, it } from "vitest";
import { parseCsv } from "../parse-csv/parse-csv.js";
import { formatCsv } from "./format-csv.js";

describe("formatCsv", () => {
    it("writes rows that parseCsv reads back", () => {
        const rows = [
            ["a", "b"],
            ["c,d", 'say "hi"'],
            ["line\nbreak", ""],
        ];
        expect(parseCsv(formatCsv({ rows }))).toEqual(rows);
        expect(
            formatCsv({
                rows: [
                    ["a", "b"],
                    ["c", "d"],
                ],
            }),
        ).toBe("a,b\r\nc,d\r\n");
    });

    it("writes records with a header in first-seen order", () => {
        const records = [
            { name: "Ada", city: "London" },
            { city: "Paris", name: "Alan", extra: "x" },
        ];
        const text = formatCsv({ rows: records });
        expect(text).toBe("name,city,extra\r\nAda,London,\r\nAlan,Paris,x\r\n");
        expect(parseCsv({ text, header: true })).toEqual([
            { name: "Ada", city: "London", extra: "" },
            { name: "Alan", city: "Paris", extra: "x" },
        ]);
    });

    it("keeps a byte order mark that belongs to the first field", () => {
        for (const rows of [
            [["\uFEFFhello", "x"]],
            [["\uFEFF"]],
            [["\uFEFFa"], ["b,c"]],
        ]) {
            expect(parseCsv(formatCsv({ rows }))).toEqual(rows);
        }
    });

    it("keeps a one-empty-field row", () => {
        expect(formatCsv({ rows: [[""]] })).toBe("\r\n");
        expect(parseCsv(formatCsv({ rows: [[""]] }))).toEqual([[""]]);
        expect(parseCsv(formatCsv({ rows: [["a"], [""], ["b"]] }))).toEqual([
            ["a"],
            [""],
            ["b"],
        ]);
    });

    it("writes numbers, booleans, null and undefined", () => {
        expect(
            formatCsv({
                rows: [[-5, 2, true, false, null, undefined]],
            }),
        ).toBe("-5,2,true,false,,\r\n");
    });

    it("guards text that starts like a formula, and leaves numbers alone", () => {
        expect(
            formatCsv({
                rows: [["=1+1", "+2", "-5", "@x", "\tA", "\rB", "ok"]],
                guardFormulas: true,
                lineEnding: "\n",
            }),
        ).toBe("'=1+1,'+2,'-5,'@x,'\tA,\"'\rB\",ok\n");
        expect(
            formatCsv({
                rows: [["\nA", "＝1+1", "＋1", "－1", "＠x"]],
                guardFormulas: true,
                lineEnding: "\n",
            }),
        ).toBe("\"'\nA\",'＝1+1,'＋1,'－1,'＠x\n");
        expect(
            formatCsv({
                rows: [[-5]],
                guardFormulas: true,
                lineEnding: "\n",
            }),
        ).toBe("-5\n");
        expect(
            formatCsv({
                rows: [{ "=a": "x" }],
                guardFormulas: true,
                lineEnding: "\n",
            }),
        ).toBe("'=a\nx\n");
        expect(formatCsv({ rows: [["-5"]], lineEnding: "\n" })).toBe("-5\n");
    });

    it("uses columns, a custom delimiter and LF", () => {
        expect(
            formatCsv({
                rows: [{ b: "2", a: "1" }],
                columns: ["a", "b"],
                delimiter: ";",
                lineEnding: "\n",
            }),
        ).toBe("a;b\n1;2\n");
    });

    it("returns empty text for no rows", () => {
        expect(formatCsv({ rows: [] })).toBe("");
    });

    it("writes the header of an empty record list with columns", () => {
        expect(formatCsv({ rows: [], columns: ["name", "city"] })).toBe(
            "name,city\r\n",
        );
    });

    it("writes an empty field for a column a record does not own", () => {
        expect(
            formatCsv({ rows: [{ a: 1 }], columns: ["a", "toString"] }),
        ).toBe("a,toString\r\n1,\r\n");
    });

    it("round-trips random rows through parseCsv", () => {
        for (let n = 0; n < 40; n += 1) {
            const rows = randomRows(n);
            expect(parseCsv(formatCsv({ rows }))).toEqual(rows);
        }
    });

    it("does not change a frozen arguments object", () => {
        const rows = Object.freeze([Object.freeze(["a", "b"])]);
        const input = Object.freeze({ rows });
        expect(formatCsv(input)).toBe("a,b\r\n");
        expect(input.rows[0]).toEqual(["a", "b"]);
    });
});

/** A small random table of strings, including awkward fields. */
function randomRows(seed: number): string[][] {
    const alphabet = ["a", ",", '"', "\n", "", " ", "z"];
    const rows: string[][] = [];
    const height = (seed % 4) + 1;
    for (let row = 0; row < height; row += 1) {
        const width = ((seed + row) % 3) + 1;
        const fields: string[] = [];
        for (let column = 0; column < width; column += 1) {
            fields.push(
                alphabet[(seed + row + column) % alphabet.length] as string,
            );
        }
        rows.push(fields);
    }

    return rows;
}
