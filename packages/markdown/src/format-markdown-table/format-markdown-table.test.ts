import { describe, expect, it } from "vitest";
import { escapeMarkdown } from "../escape-markdown/escape-markdown.js";
import { formatMarkdownTable } from "./format-markdown-table.js";

describe("formatMarkdownTable", () => {
    it("writes a header, an alignment row and padded cells", () => {
        expect(formatMarkdownTable({ header: ["n"], rows: [["1"]] })).toBe(
            "| n   |\n| :-- |\n| 1   |",
        );
        expect(
            formatMarkdownTable({
                header: ["name", "n"],
                rows: [["Ada", "2"]],
                align: ["left", "right"],
            }),
        ).toBe("| name |   n |\n| :--- | --: |\n| Ada  |   2 |");
    });

    it("escapes pipes, turns breaks into br and pads a short row", () => {
        expect(
            formatMarkdownTable({
                header: ["a"],
                rows: [["x|y"], ["p\nq"]],
            }),
        ).toBe("| a      |\n| :----- |\n| x\\|y   |\n| p<br>q |");
        expect(formatMarkdownTable({ header: ["a", "b"], rows: [["x"]] })).toBe(
            "| a   | b   |\n| :-- | :-- |\n| x   |     |",
        );
    });

    it.each([
        ["a|b", "a\\|b"],
        ["a\\|b", "a\\|b"],
        ["a\\\\|b", "a\\\\\\|b"],
        ["`a|b`", "`a\\|b`"],
        ["`a\\|b`", "`a\\\\|b`"],
        ["`a\\|b", "`a\\|b"],
        ["\\`a\\|b`", "\\`a\\|b`"],
        ["``a`\\|b``", "``a`\\\\|b``"],
    ])("writes the pipe of %j as %j", (cell, written) => {
        expect(formatMarkdownTable({ rows: [[cell]] }).split("\n")[2]).toBe(
            `| ${written} |`,
        );
    });

    it("escapes a pipe once in text from escapeMarkdown", () => {
        const table = formatMarkdownTable({ rows: [[escapeMarkdown("a|b")]] });
        expect(table.split("\n")[2]).toBe("| a\\|b |");
    });

    it("writes an empty header when none is given", () => {
        expect(formatMarkdownTable({ rows: [["a", "b"]] })).toBe(
            "|     |     |\n| :-- | :-- |\n| a   | b   |",
        );
        expect(formatMarkdownTable({ rows: [] })).toBe("");
    });
});

describe("formatMarkdownTable with a very wide cell over many rows", () => {
    it("writes the table without padding", () => {
        const wide = "x".repeat(50_000);
        const rows = Array.from({ length: 20_000 }, () => ["y", "z"]);
        const table = formatMarkdownTable({ header: [wide, "b"], rows });
        expect(table.split("\n").slice(0, 3)).toEqual([
            `| ${wide} | b |`,
            "| :-- | :-- |",
            "| y | z |",
        ]);
    });
});
