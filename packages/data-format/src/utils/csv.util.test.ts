import { describe, expect, it } from "vitest";
import {
    createCsvReader,
    createCsvRecord,
    readCsvDelimiter,
} from "./csv.util.js";

/** The rows of `chunks`, read with `delimiter`. */
function read(chunks: string[], delimiter = ","): string[][] {
    const rows: string[][] = [];
    const reader = createCsvReader({
        delimiter,
        onRow: (row) => rows.push(row),
    });
    for (const chunk of chunks) reader.write(chunk);
    reader.end();

    return rows;
}

describe("createCsvReader", () => {
    const samples: [string, string][] = [
        ['a,"b\r\nc ""d""",e\r\nf,,\r\n\r\n"g"h,i', ","],
        ['1||"2||3"||4|\r\n5|||6\r7||', "||"],
        ['"open\r\nstill', ","],
        ['""', ","],
        ["a,", ","],
        ["x\n|", "||"],
    ];

    it.each(samples)(
        "reads %j the same however it is cut",
        (text, delimiter) => {
            const whole = read([text], delimiter);
            for (let cut = 0; cut <= text.length; cut += 1) {
                expect(
                    read([text.slice(0, cut), text.slice(cut)], delimiter),
                ).toEqual(whole);
            }
            expect(read([...text], delimiter)).toEqual(whole);
        },
    );

    it("counts lines only for a caller that wants faults", () => {
        const found: unknown[] = [];
        const lines: number[] = [];
        const reader = createCsvReader({
            delimiter: ",",
            onRow: (_, line) => lines.push(line),
            onProblem: (problem) => found.push(problem),
        });
        for (const character of '"a\r\nb"\r\n"c\n\rd"x\n"e') {
            reader.write(character);
        }
        reader.end();

        expect(lines).toEqual([1, 3, 6]);
        expect(found).toEqual([
            { type: "text-after-quote", line: 5, row: 2, column: 1 },
            { type: "unclosed-quote", line: 6, row: 3, column: 1 },
        ]);
    });
});

describe("createCsvReader line count", () => {
    it("counts a line break after an escaped quote", () => {
        const lines: number[] = [];
        const reader = createCsvReader({
            delimiter: ",",
            onRow: (_, line) => lines.push(line),
            onProblem: () => undefined,
        });
        for (const character of '"a\r""\nb"\nc') reader.write(character);
        reader.end();

        expect(lines).toEqual([1, 4]);
    });
});

describe("readCsvDelimiter and createCsvRecord", () => {
    it("falls back to a comma and skips a blank line", () => {
        expect(readCsvDelimiter('"')).toBe(",");
        expect(readCsvDelimiter(";")).toBe(";");
        expect(createCsvRecord(["a", "b"], [""])).toBeUndefined();
        expect(createCsvRecord(["a"], [""])).toEqual({ a: "" });
        expect(createCsvRecord(["a", "b"], [""], true)).toEqual({
            a: "",
            b: "",
        });
    });
});
