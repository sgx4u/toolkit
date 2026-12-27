import { describe, expect, it } from "vitest";
import { formatTextTable } from "./format-text-table.js";

describe("formatTextTable", () => {
    it("pads columns and writes a header rule", () => {
        expect(
            formatTextTable({
                rows: [
                    ["a", "b"],
                    ["c", "d"],
                ],
            }),
        ).toBe("a  b\nc  d");
        expect(formatTextTable({ header: ["n"], rows: [["1"]] })).toBe(
            "n\n-\n1",
        );
        expect(formatTextTable({ rows: [] })).toBe("");
    });

    it("takes the bare rows", () => {
        expect(formatTextTable([["a", "b"]])).toBe("a  b");
        expect(formatTextTable([])).toBe("");
    });

    it("aligns, keeps wide characters straight and splits cell lines", () => {
        expect(
            formatTextTable({
                header: ["name", "n"],
                rows: [["Ada", "2"]],
                align: ["left", "right"],
            }),
        ).toBe("name  n\n----  -\nAda   2");
        expect(
            formatTextTable({
                rows: [
                    ["あ", "x"],
                    ["a", "yy"],
                ],
            }),
        ).toBe("あ  x\na   yy");
        expect(formatTextTable({ rows: [["a\nb", "c"]] })).toBe("a  c\nb");
        expect(formatTextTable({ rows: [["a"], ["b", "c"]] })).toBe("a\nb  c");
        expect(
            formatTextTable({
                rows: [["a", "bb"]],
                align: ["center", "left"],
            }),
        ).toBe("a  bb");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            rows: Object.freeze([Object.freeze(["a"])]),
        });
        expect(formatTextTable(input)).toBe("a");
        expect(input.rows[0]?.[0]).toBe("a");
    });

    it("formats a cell with very many lines", () => {
        const cell = "a\n".repeat(200_000);

        expect(formatTextTable({ rows: [[cell]] })).toContain("a\na");
    });

    it("puts the odd space of a centred cell on the right", () => {
        expect(
            formatTextTable({
                rows: [
                    ["a", "|"],
                    ["abcd", "|"],
                ],
                align: ["center"],
            }),
        ).toBe(" a    |\nabcd  |");
    });
});
