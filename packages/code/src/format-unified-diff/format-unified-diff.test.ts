import { describe, expect, it } from "vitest";
import { formatUnifiedDiff } from "./format-unified-diff.js";

describe("formatUnifiedDiff", () => {
    it("returns empty text for equal inputs", () => {
        expect(formatUnifiedDiff({ first: "same", second: "same" })).toBe("");
        expect(formatUnifiedDiff({ first: "", second: "" })).toBe("");
    });

    it("writes a hunk with context, a length of 1 and an empty side", () => {
        expect(formatUnifiedDiff({ first: "a\nb\n", second: "a\nc\n" })).toBe(
            "--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\n-b\n+c\n",
        );
        expect(formatUnifiedDiff({ first: "only\n", second: "ONLY\n" })).toBe(
            "--- first\n+++ second\n@@ -1 +1 @@\n-only\n+ONLY\n",
        );
        expect(formatUnifiedDiff({ first: "", second: "x\ny\n" })).toBe(
            "--- first\n+++ second\n@@ -0,0 +1,2 @@\n+x\n+y\n",
        );
        expect(formatUnifiedDiff({ first: "x\ny\n", second: "" })).toBe(
            "--- first\n+++ second\n@@ -1,2 +0,0 @@\n-x\n-y\n",
        );
    });

    it("marks a missing final newline and keeps a carriage return", () => {
        expect(formatUnifiedDiff({ first: "a\nb", second: "a\nc" })).toBe(
            "--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\n-b\n\\ No newline at end of file\n+c\n\\ No newline at end of file\n",
        );
        expect(
            formatUnifiedDiff({
                first: "a\r\nb\r\n",
                second: "a\r\nc\r\n",
            }),
        ).toBe("--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\r\n-b\r\n+c\r\n");
    });

    it("joins hunks whose context touches and honours contextLines 0", () => {
        const first = "1\n2\n3\n4\n5\n6\n7\n";
        const second = "1\nX\n3\n4\n5\nY\n7\n";
        const joined = formatUnifiedDiff({ first, second, contextLines: 3 });
        expect(joined.match(/^@@/gm)?.length).toBe(1);
        const split = formatUnifiedDiff({ first, second, contextLines: 0 });
        expect(split).toContain("@@ -2 +2 @@\n-2\n+X\n");
        expect(split).toContain("@@ -6 +6 @@\n-6\n+Y\n");
    });

    it("applies hunks back to the second text", () => {
        const cases = [
            { first: "a\nb\nc\n", second: "a\nB\nc\n" },
            { first: "only\n", second: "ONLY\n" },
            { first: "", second: "x\n" },
            { first: "x\n", second: "" },
            { first: "a\nb", second: "a\nc" },
            { first: "a\r\nb\r\n", second: "a\r\nc\r\n" },
            { first: "keep\n", second: "keep\nmore\n" },
            { first: "a\rb\rc", second: "a\rX\rc" },
            { first: "a\r", second: "a\r\n" },
        ];
        for (const sample of cases) {
            const patch = formatUnifiedDiff(sample);
            expect(applyUnifiedDiff(sample.first, patch)).toBe(sample.second);
        }
    });
});

/** Applies the output of `formatUnifiedDiff` to `first`, as git does. */
function applyUnifiedDiff(first: string, patch: string): string {
    const source = first.match(/[^\n]*\n|[^\n]+$/gu) ?? [];
    let result = "";
    let cursor = 0;
    for (const hunk of patch.split(/^(?=@@ )/mu).slice(1)) {
        const [, start, count] = /^@@ -(\d+)(?:,(\d+))? /u.exec(hunk) ?? [];
        const from = count === "0" ? Number(start) : Number(start) - 1;
        result += source.slice(cursor, from).join("");
        cursor = from;
        const marker = "\n\\ No newline at end of file\n";
        const lines = hunk.match(
            /[^\n]*\n(?:\\ No newline at end of file\n)?/gu,
        );
        for (const written of (lines ?? []).slice(1)) {
            const line = written.endsWith(marker)
                ? written.slice(0, -marker.length)
                : written;
            if (!line.startsWith("+")) {
                expect(line.slice(1)).toBe(source[cursor]);
                cursor += 1;
            }
            if (!line.startsWith("-")) result += line.slice(1);
        }
    }

    return result + source.slice(cursor).join("");
}
