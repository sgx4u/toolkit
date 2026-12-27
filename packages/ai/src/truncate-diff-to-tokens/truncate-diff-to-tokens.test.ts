import { parseUnifiedDiff } from "@sgx4u/code";
import { countTokens } from "../count-tokens/count-tokens.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { describe, expect, it } from "vitest";
import { truncateDiffToTokens } from "./truncate-diff-to-tokens.js";

const countWords = (text: string) =>
    text.trim().split(/\s+/).filter(Boolean).length;
const countCharacters = (text: string) => text.length;
const cut = () => "[cut]";

/** A git diff of one file that adds `count` lines in one hunk. */
function makeFile(path: string, count: number): string {
    const lines = Array.from({ length: count }, (_value, index) => {
        return `+line ${index}\n`;
    });

    return `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -0,0 +1,${count} @@\n${lines.join("")}`;
}

describe("truncateDiffToTokens", () => {
    it("returns a diff that fits unchanged", () => {
        const diff = makeFile("a.ts", 2);

        expect(truncateDiffToTokens({ diff, maxTokens: 1000 })).toEqual({
            diff,
            truncated: false,
            tokenCount: estimateTokenCount(diff),
            cutPaths: [],
            omittedPaths: [],
        });
        expect(truncateDiffToTokens({ diff: "", maxTokens: 1 }).diff).toBe("");
    });

    it("keeps a small file whole after a large one", () => {
        const diff = makeFile("big.ts", 500) + makeFile("small.ts", 2);
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 200,
            countTokens: countWords,
        });

        expect(result.diff).toContain(makeFile("small.ts", 2));
        expect(result.diff).toContain("+line 0\n");
        expect(result.diff).toMatch(/\[truncated: ~\d+ tokens omitted\]$/);
        expect(result.cutPaths).toEqual(["big.ts"]);
        expect(result.omittedPaths).toEqual([]);
        expect(result.tokenCount).toBe(countWords(result.diff));
        expect(result.tokenCount).toBeGreaterThan(190);
        expect(result.tokenCount).toBeLessThanOrEqual(200);
    });

    it("shares the room evenly between two large files", () => {
        const result = truncateDiffToTokens({
            diff: makeFile("a", 300) + makeFile("b", 300),
            maxTokens: 200,
            countTokens: countWords,
        });
        const [first, second] = parseUnifiedDiff(result.diff);

        expect(result.cutPaths).toEqual(["a", "b"]);
        expect(
            Math.abs(
                first!.hunks[0]!.lines.length - second!.hunks[0]!.lines.length,
            ),
        ).toBeLessThanOrEqual(2);
        expect(first!.brokenHunkIndex).toBeUndefined();
        expect(second!.brokenHunkIndex).toBeUndefined();
    });

    it("keeps whole hunks before the start of a large one", () => {
        const large = "+x y z\n".repeat(50);
        const diff = `--- a/f\n+++ b/f\n@@ -0,0 +1,50 @@ large\n${large}@@ -80 +130 @@ small\n-a\n+b\n`;
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 40,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.diff).toContain("@@ -80 +130 @@ small\n-a\n+b\n[cut]");
        expect(result.diff).toMatch(/@@ -0,0 \+1,\d+ @@ large\n\+x y z\n/);
        expect(parseUnifiedDiff(result.diff)[0]!.brokenHunkIndex).toBe(
            undefined,
        );
    });

    it("ends a cut hunk beside an unchanged line", () => {
        const diff =
            "--- a/f\n+++ b/f\n@@ -1,6 +1,6 @@\n-a\n+b\n c\n-d\n-e\n+f\n+g\n h\n";
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 47,
            countTokens: countCharacters,
            marker: () => "",
        });

        expect(result.diff).toBe(
            "--- a/f\n+++ b/f\n@@ -1,2 +1,2 @@\n-a\n+b\n c\n",
        );
        expect(result.cutPaths).toEqual(["f"]);
    });

    it("leaves whole files out when the headers do not fit", () => {
        const diff = ["a", "b", "c"].map((path) => makeFile(path, 20)).join("");
        const header = "diff --git a/a b/a\n--- a/a\n+++ b/a\n";
        const result = truncateDiffToTokens({
            diff,
            maxTokens: header.length + 60,
            countTokens: countCharacters,
        });

        expect(result.diff.startsWith(header)).toBe(true);
        expect(result.cutPaths).toEqual(["a"]);
        expect(result.omittedPaths).toEqual(["b", "c"]);
        expect(result.diff).toContain("[truncated: 2 files left out, ~");
        expect(result.tokenCount).toBeLessThanOrEqual(header.length + 60);
    });

    it("gives the marker alone when nothing fits", () => {
        const diff = makeFile("a", 20);
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 5,
            countTokens: countCharacters,
            marker: cut,
        });

        expect(result).toEqual({
            diff: "[cut]",
            truncated: true,
            tokenCount: 5,
            cutPaths: [],
            omittedPaths: ["a"],
        });
        expect(
            truncateDiffToTokens({
                diff,
                maxTokens: 60,
                countTokens: countCharacters,
            }).diff,
        ).toMatch(/^\[truncated: 1 file left out, ~\d+ tokens omitted\]$/);
    });

    it("keeps the headers of renames, mode changes and binary files", () => {
        const headers = [
            "diff --git a/old b/new\nsimilarity index 100%\nrename from old\nrename to new\n",
            "diff --git a/run b/run\nold mode 100644\nnew mode 100755\n",
            "diff --git a/i.png b/i.png\nBinary files a/i.png and b/i.png differ\n",
        ].join("");
        const result = truncateDiffToTokens({
            diff: headers + makeFile("big", 500),
            maxTokens: 100,
            countTokens: countWords,
        });

        expect(result.diff.startsWith(headers)).toBe(true);
        expect(result.cutPaths).toEqual(["big"]);
    });

    it("leaves the data of a binary patch out whole", () => {
        const header =
            "diff --git a/i.png b/i.png\nindex 1111111..2222222 100644\n";
        const diff = `${header}GIT binary patch\nliteral 10\n${"zcmV\n".repeat(100)}`;
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 30,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.diff).toBe(`${header}[cut]`);
        expect(result.cutPaths).toEqual(["i.png"]);
    });

    it("cuts the message of git show between lines", () => {
        const message = `commit abc\n\n${"    a long message line\n".repeat(100)}\n`;
        const result = truncateDiffToTokens({
            diff: message + makeFile("a", 3),
            maxTokens: 80,
            countTokens: countWords,
        });

        expect(result.diff.startsWith("commit abc\n\n    a long")).toBe(true);
        expect(result.diff).toContain(makeFile("a", 3));
        expect(result.cutPaths).toEqual([]);
        expect(result.diff).toContain("[truncated: ~");
    });

    it("cuts hunks of a merge and hunks with no header", () => {
        const merge = `diff --cc f\n--- a/f\n+++ b/f\n@@@ -1,30 -1,30 +1,30 @@@\n${"- a\n +b\n".repeat(30)}`;
        const merged = truncateDiffToTokens({
            diff: merge,
            maxTokens: 40,
            countTokens: countWords,
            marker: cut,
        });
        expect(merged.diff).toMatch(/@@@ -\S+ -\S+ \+\S+ @@@\n- a\n/);
        expect(merged.cutPaths).toEqual(["f"]);

        const patched = truncateDiffToTokens({
            diff: `@@ -0,0 +1,50 @@\n${"+a\n".repeat(50)}`,
            maxTokens: 20,
            countTokens: countWords,
            marker: cut,
        });
        expect(patched.diff).toMatch(/^@@ -0,0 \+1,\d+ @@\n(\+a\n)+\[cut\]$/);
        expect(patched.cutPaths).toEqual([]);
        expect(patched.omittedPaths).toEqual([]);
    });

    it("lists a file of two commits once", () => {
        const diff = `${makeFile("a", 40)}commit x\n\n${makeFile("a", 40)}`;
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 60,
            countTokens: countWords,
        });

        expect(result.cutPaths).toEqual(["a"]);
        expect(result.omittedPaths).toEqual([]);
    });

    it("keeps CRLF line ends and ends the last line before the marker", () => {
        const crlf = truncateDiffToTokens({
            diff: makeFile("a", 100).replaceAll("\n", "\r\n"),
            maxTokens: 50,
            countTokens: countWords,
            marker: cut,
        });
        expect(crlf.diff).toMatch(/\+line \d+\r\n\[cut\]$/);

        const bare = "--- a/b\n+++ b/b\n@@ -1 +1 @@\n-x\n+y";
        const result = truncateDiffToTokens({
            diff: makeFile("a", 100) + bare,
            maxTokens: 50,
            countTokens: countWords,
            marker: cut,
        });
        expect(result.diff.endsWith("-x\n+y\n[cut]")).toBe(true);
    });

    it("holds the limit with a counter that counts more for joined parts", () => {
        const joined = (text: string) =>
            text.length + (text.match(/diff --git/g)?.length ?? 0) ** 2 * 10;
        const diff = Array.from({ length: 8 }, (_value, index) =>
            makeFile(`f${index}`, 30),
        ).join("");
        const result = truncateDiffToTokens({
            diff,
            maxTokens: 900,
            countTokens: joined,
        });

        expect(result.tokenCount).toBeLessThanOrEqual(900);
        expect(result.diff).toContain("diff --git");
    });

    it("holds the limit with a real tokenizer", () => {
        const diff = makeFile("a.ts", 200) + makeFile("b.ts", 200);
        for (const maxTokens of [30, 100, 500]) {
            const result = truncateDiffToTokens({
                diff,
                maxTokens,
                countTokens,
            });
            expect(countTokens(result.diff)).toBeLessThanOrEqual(maxTokens);
        }
    });

    it("throws for a size it cannot use", () => {
        const diff = makeFile("a", 20);

        expect(() => truncateDiffToTokens({ diff, maxTokens: 0 })).toThrow(
            new RangeError(
                "truncateDiffToTokens: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() => truncateDiffToTokens({ diff, maxTokens: 1 })).toThrow(
            new RangeError(
                "truncateDiffToTokens: maxTokens must be at least the token count of the marker, received 1",
            ),
        );
    });

    it("handles many files and long hunks in time", () => {
        const many = Array.from({ length: 3000 }, (_value, index) =>
            makeFile(`f${index}`, 5),
        ).join("");
        const started = performance.now();
        truncateDiffToTokens({ diff: many, maxTokens: 20_000 });
        truncateDiffToTokens({
            diff: makeFile("a", 100_000),
            maxTokens: 50_000,
        });

        expect(performance.now() - started).toBeLessThan(5000);
    });
});
