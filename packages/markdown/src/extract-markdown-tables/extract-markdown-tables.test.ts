import { describe, expect, it } from "vitest";
import { formatMarkdownTable } from "../format-markdown-table/format-markdown-table.js";
import { extractMarkdownTables } from "./extract-markdown-tables.js";

describe("extractMarkdownTables", () => {
    it("reads header, rows and alignment", () => {
        const markdown =
            "Intro\n| a | b | c |\n| :-- | :-: | --: |\n| 1 | 2 | 3 |\n\nAfter";

        expect(extractMarkdownTables(markdown)).toEqual([
            {
                header: ["a", "b", "c"],
                rows: [["1", "2", "3"]],
                align: ["left", "center", "right"],
            },
        ]);
    });

    it("fills short rows, cuts long ones and reads rows without pipes", () => {
        const [table] = extractMarkdownTables(
            "a|b\n-|-\n1\n2|3|4\nplain\n# End",
        );

        expect(table?.rows).toEqual([
            ["1", ""],
            ["2", "3"],
            ["plain", ""],
        ]);
    });

    it("unescapes pipes and keeps inline markup", () => {
        const [table] = extractMarkdownTables("| **a** | x \\| y |\n|---|---|");

        expect(table).toEqual({
            header: ["**a**", "x | y"],
            rows: [],
            align: ["left", "left"],
        });
    });

    it.each([
        "```\n| a |\n|---|\n```",
        "    | a |\n    |---|",
        "<!--\n| a |\n|---|\n-->",
        "---\ntitle: x\nt: |\n  |---|\n---",
        "| a | b |\n|---|",
        "a\n---",
        "| a |",
        "",
    ])("finds no table in %j", (markdown) => {
        expect(extractMarkdownTables(markdown)).toEqual([]);
    });

    it("reads tables in quotes and list items", () => {
        const markdown = "> | a |\n> |---|\n> | 1 |\n\n- x\n\n  | b |\n  |---|";

        expect(
            extractMarkdownTables(markdown).map((table) => table.header),
        ).toEqual([["a"], ["b"]]);
    });

    it("reads back what formatMarkdownTable writes", () => {
        const table = {
            header: ["name", "note"],
            rows: [["a|b", "x<br>y"]],
            align: ["right", "center"] as const,
        };

        expect(extractMarkdownTables(formatMarkdownTable(table))).toEqual([
            table,
        ]);
    });

    it("stops before short rows fill too many cells", () => {
        const header = "a|".repeat(1000);
        const markdown = `${header}\n${"-|".repeat(1000)}\n${"1\n".repeat(600)}`;

        expect(extractMarkdownTables(markdown)[0]?.rows).toHaveLength(500);
    });
});

describe("extractMarkdownTables with tabs", () => {
    it("reads a divider row that holds tabs", () => {
        expect(
            extractMarkdownTables("| a | b |\n|\t---|---|\t\n| 1 | 2 |"),
        ).toEqual([
            { header: ["a", "b"], rows: [["1", "2"]], align: ["left", "left"] },
        ]);
    });

    it.each(["Options:\n- |", "a|b\n- | -", "a|b\n-\t| -"])(
        "reads a list item, not a table, in %j",
        (markdown) => {
            expect(extractMarkdownTables(markdown)).toEqual([]);
        },
    );
});

describe("extractMarkdownTables with many short rows", () => {
    it("fills one limit of cells over all tables", () => {
        const table = `${"|a".repeat(501)}|\n${"|-".repeat(501)}|\n${"b\n".repeat(600)}\n`;
        const rows = extractMarkdownTables(table.repeat(3)).map(
            (found) => found.rows.length,
        );
        expect(rows).toEqual([600, 400, 0]);
    });

    it.each(["# b", "> b", "- b", "1. b", "***", "```", "<div>", "    b"])(
        "ends a table at a line that starts another block: %j",
        (line) => {
            expect(extractMarkdownTables(`| a |\n|---|\n${line}`)).toEqual([
                { header: ["a"], rows: [], align: ["left"] },
            ]);
        },
    );
});
