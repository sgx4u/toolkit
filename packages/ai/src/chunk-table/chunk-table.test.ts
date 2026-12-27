import { describe, expect, it } from "vitest";
import { chunkTable } from "./chunk-table.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;
const countChars = (text: string): number => text.length;

const rows = [
    ["name", "n"],
    ["a", "1"],
    ["b", "2"],
    ["c", "3"],
];

describe("chunkTable", () => {
    it("returns a table that fits as one chunk", () => {
        const chunks = chunkTable({
            rows,
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.start).toBe(0);
        expect(chunks[0]!.end).toBe(3);
        expect(chunks[0]!.text).toContain("| name | n |");
    });

    it("repeats the header on every chunk", () => {
        const chunks = chunkTable({
            rows,
            maxTokens: 45,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.text.startsWith("| name | n |")).toBe(true);
            expect(chunk.tokenCount).toBeLessThanOrEqual(45);
        }
        expect(chunks[0]!.start).toBe(0);
        expect(chunks.at(-1)!.end).toBe(3);
    });

    it("takes a header separately and writes CSV", () => {
        const chunks = chunkTable({
            header: ["name", "n"],
            rows: [
                ["a", "1"],
                ["b", "2"],
            ],
            format: "csv",
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks[0]!.text).toBe("name,n\na,1\nb,2");
    });

    it("parses quoted CSV fields that hold a comma, a quote and a line break", () => {
        const chunks = chunkTable({
            text: 'name,note\n"a,b","say ""hi""\nthere"\nc,d\n',
            format: "csv",
            maxTokens: 80,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.text).toContain('"a,b"');
        expect(chunks[0]!.text).toContain('"say ""hi""\nthere"');
        expect(chunks[0]!.end).toBe(2);
    });

    it("repeats whole rows when overlapTokens allows it", () => {
        const chunks = chunkTable({
            rows,
            maxTokens: 50,
            overlapTokens: 20,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[1]!.start).toBeLessThan(chunks[0]!.end);
    });

    it("returns [] for a header with no data rows", () => {
        expect(
            chunkTable({
                rows: [["name", "n"]],
                maxTokens: 20,
                countTokens: countChars,
            }),
        ).toEqual([]);
    });

    it("throws when one row with the header does not fit", () => {
        expect(() =>
            chunkTable({
                rows: [
                    ["name", "n"],
                    ["abcdefghij", "1"],
                ],
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countChars,
            }),
        ).toThrow(RangeError);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => chunkTable({ rows, maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkTable: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("covers every data row and stays within the limit", () => {
        const data = Array.from({ length: 12 }, (_, index) => [
            `r${index}`,
            String(index),
        ]);
        const chunks = chunkTable({
            header: ["id", "n"],
            rows: data,
            maxTokens: 70,
            overlapTokens: 0,
            countTokens: countChars,
        });
        const seen = new Set<number>();
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBe(countChars(chunk.text));
            expect(chunk.tokenCount).toBeLessThanOrEqual(70);
            for (let row = chunk.start; row < chunk.end; row += 1) {
                seen.add(row);
            }
        }
        expect([...seen].sort((left, right) => left - right)).toEqual(
            data.map((_, index) => index),
        );
    });

    it("writes a row that does not fit as several rows with the same columns", () => {
        const chunks = chunkTable({
            rows: [
                ["id", "note"],
                ["1", "one two three four five six seven eight nine ten"],
                ["2", "x"],
            ],
            maxTokens: 56,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.map(({ start, end }) => [start, end])).toEqual([
            [0, 1],
            [0, 1],
            [0, 2],
        ]);
        expect(chunks.map(({ text }) => text.split("\n").slice(2))).toEqual([
            ["| 1 | one two three four  |"],
            ["|  | five six seven eight  |"],
            ["|  | nine ten |", "| 2 | x |"],
        ]);
    });

    it("fills a short row and widens a short header, so every chunk has the same columns", () => {
        const [chunk] = chunkTable({
            rows: [["a"], ["1", "2"], ["3"]],
            format: "csv",
        });

        expect(chunk!.text).toBe("a,\n1,2\n3,");
    });

    it("skips blank lines of delimited text", () => {
        const [chunk] = chunkTable({
            text: "a,b\r\n\r\n1,2\r\n",
            format: "csv",
        });

        expect(chunk!.text).toBe("a,b\n1,2");
    });

    it("throws for an empty row when the header leaves no room for it", () => {
        expect(() =>
            chunkTable({
                rows: [["header"], [""]],
                format: "csv",
                maxTokens: 6,
                countTokens: countChars,
            }),
        ).toThrow(
            "chunkTable: maxTokens must be at least the token count of the header with one character of a row, received 6",
        );
    });

    it("keeps every character of a cell in a row that is split", () => {
        const note = "  one two  three four five six seven eight nine ten  ";
        const chunks = chunkTable({
            rows: [
                ["id", "note"],
                ["1", note],
            ],
            format: "csv",
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        expect(
            chunks
                .flatMap(({ text }) => text.split("\n").slice(1))
                .map((row) => row.slice(row.indexOf(",") + 1))
                .join(""),
        ).toBe(note);
    });

    it.each(["", '"', "\n"])("throws for the delimiter %j", (delimiter) => {
        const message = `chunkTable: delimiter must be one or more characters without a quote or a line break, received ${JSON.stringify(delimiter)}`;

        expect(() => chunkTable({ text: "a,b\n1,2", delimiter })).toThrow(
            new RangeError(message),
        );
        expect(() =>
            chunkTable({ rows: [["a"], ["1"]], format: "csv", delimiter }),
        ).toThrow(new RangeError(message));
    });

    it("moves a word that fits whole in the next row", () => {
        const chunks = chunkTable({
            rows: [
                ["id", "note"],
                ["abcdefgh", "remarkable"],
            ],
            maxTokens: 48,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text.split("\n").at(-1))).toEqual([
            "| abcdefgh |  |",
            "|  | remarkable |",
        ]);
    });

    it("splits a cell that holds a long run of spaces", () => {
        const cell = `a${" ".repeat(100)}b`;
        const chunks = chunkTable({
            rows: [["n"], [cell]],
            format: "csv",
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map(({ text }) => text.slice(2)).join("")).toBe(cell);
        for (const { tokenCount } of chunks) {
            expect(tokenCount).toBeLessThanOrEqual(20);
        }
    });

    it("keeps a cell that holds a backslash before a pipe", () => {
        const [chunk] = chunkTable({
            rows: [
                ["pattern", "note"],
                ["grep 'a\\|b'", "x"],
            ],
        });

        expect(chunk!.text).toContain("| grep 'a\\\\\\|b' | x |");
    });

    it("keeps a row whose only cell is empty", () => {
        const text = 'name\na\n""\nb';

        expect(chunkTable({ text, format: "csv" })).toMatchObject([
            { text, start: 0, end: 3 },
        ]);
        expect(
            chunkTable({ rows: [["name"], ["a"], [""], ["b"]], format: "csv" }),
        ).toMatchObject([{ text, start: 0, end: 3 }]);
        expect(chunkTable({ text })[0]?.text).toContain("| a |\n|  |\n| b |");
    });
});

describe("chunkTable without overlap", () => {
    it("repeats no row that the counter gives no tokens", () => {
        const chunks = chunkTable({
            header: ["h"],
            rows: [["a"], ["..."], ["b c"]],
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: (text) => text.match(/\w+/g)?.length ?? 0,
        });

        expect(chunks.map((chunk) => chunk.start)).toEqual([0, 2]);
    });
});

describe("chunkTable with a delimiter of several characters", () => {
    it.each([
        ["::", "Note:"],
        ["||", "a|"],
        ["::", ":x"],
    ])("reads back the cells around %s, such as %s", (delimiter, cell) => {
        const options = { delimiter, maxTokens: 100, overlapTokens: 0 };
        const rows = [
            ["k", "v"],
            [cell, "x"],
        ];
        const [csv] = chunkTable({ ...options, rows, format: "csv" });
        const [read] = chunkTable({ ...options, text: csv!.text });

        expect(read!.text).toBe(chunkTable({ ...options, rows })[0]!.text);
    });

    it("cuts a long cell for the given locale", () => {
        expect(() =>
            chunkTable({
                rows: [["k"], ["one two three four five"]],
                maxTokens: 25,
                overlapTokens: 0,
                countTokens: (text) => text.length,
                locale: "not a tag",
            }),
        ).toThrow(RangeError);
    });
});

describe("chunkTable with a very long cell", () => {
    it("does not count the whole cell again for every row", () => {
        const cell = "one two three. ".repeat(4000);
        let counted = 0;
        const chunks = chunkTable({
            rows: [["h"], [cell]],
            format: "csv",
            maxTokens: 2000,
            overlapTokens: 0,
            countTokens: (text) => {
                counted += text.length;
                return text.length;
            },
        });

        const parts = chunks.flatMap(({ text }) => text.split("\n").slice(1));
        expect(parts.join("")).toBe(cell);
        expect(counted).toBeLessThan(cell.length * 100);
    });
});
