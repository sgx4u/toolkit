import { describe, expect, it } from "vitest";
import { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
import { getDiffRows } from "../get-diff-rows/get-diff-rows.js";
import type { DiffRowType } from "../get-diff-rows/get-diff-rows.type.js";
import { parseUnifiedDiff } from "../parse-unified-diff/parse-unified-diff.js";
import { getUnifiedDiffRows } from "./get-unified-diff-rows.js";

/** The rows of the first file of `patch`. */
function rowsOf(patch: string): DiffRowType[][] {
    return parseUnifiedDiff(patch).slice(0, 1).flatMap(getUnifiedDiffRows);
}

describe("getUnifiedDiffRows", () => {
    it("gives the rows that getDiffRows gives for the two texts", () => {
        const lines = Array.from({ length: 60 }, (_, index) => `line ${index}`);
        const first = `${lines.join("\n")}\n`;
        const second = [
            "added first",
            ...lines.slice(0, 20),
            "row 20",
            "line number 21",
            ...lines.slice(22, 40),
            ...lines.slice(43),
            "",
        ].join("\n");
        const patch = formatUnifiedDiff({ first, second });
        const rows = rowsOf(patch);
        expect(rows.length).toBeGreaterThan(2);
        expect(rows.flat()).toEqual(
            getDiffRows({ first, second, contextLines: 3 }),
        );
    });

    it("numbers the lines of a new, a deleted and an empty side", () => {
        expect(
            rowsOf("--- /dev/null\n+++ b/x\n@@ -0,0 +1,2 @@\n+a\n+\n"),
        ).toEqual([
            [
                {
                    type: "insert",
                    second: {
                        lineNumber: 1,
                        parts: [{ type: "insert", text: "a" }],
                    },
                },
                { type: "insert", second: { lineNumber: 2, parts: [] } },
            ],
        ]);
        expect(rowsOf("--- a/x\n+++ /dev/null\n@@ -1 +0,0 @@\n-a\n")).toEqual([
            [
                {
                    type: "delete",
                    first: {
                        lineNumber: 1,
                        parts: [{ type: "delete", text: "a" }],
                    },
                },
            ],
        ]);
    });

    it("counts on from the empty side of a hunk without context", () => {
        const [rows] = rowsOf("@@ -4,0 +5 @@\n+a\n");
        expect(rows).toEqual([
            {
                type: "insert",
                second: {
                    lineNumber: 5,
                    parts: [{ type: "insert", text: "a" }],
                },
            },
        ]);
    });

    it("shows a changed line end as a change without marked words", () => {
        const equal = {
            lineNumber: 1,
            parts: [{ type: "equal", text: "a" }],
        };
        const change = [[{ type: "change", first: equal, second: equal }]];
        expect(
            rowsOf("@@ -1 +1 @@\n-a\n\\ No newline at end of file\n+a\n"),
        ).toEqual(change);
        expect(rowsOf("@@ -1 +1 @@\n-a\r\n+a\n")).toEqual(change);
    });

    it("gives nothing for a file without hunks", () => {
        expect(getUnifiedDiffRows({ hunks: [] })).toEqual([]);
    });
});
