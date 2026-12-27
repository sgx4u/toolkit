import {
    applyUnifiedDiff,
    formatUnifiedDiff,
    parseUnifiedDiff,
} from "@sgx4u/code";
import { describe, expect, it } from "vitest";
import { chunkDiff } from "./chunk-diff.js";

const countCharacters = (text: string): number => text.length;

const first = "--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-1\n+2\n";
const second = "--- a/b.ts\n+++ b/b.ts\n@@ -1 +1 @@\n-3\n+4\n";

/** Splits with one token for each character. */
const split = (diff: string, maxTokens: number) =>
    chunkDiff({ diff, maxTokens, countTokens: countCharacters });

describe("chunkDiff", () => {
    it("keeps a diff that fits as one chunk", () => {
        const diff = first + second;

        expect(split(diff, 100)).toEqual([
            {
                text: diff,
                paths: ["a.ts", "b.ts"],
                start: 0,
                end: diff.length,
                tokenCount: diff.length,
            },
        ]);
        expect(chunkDiff(diff)[0]?.text).toBe(diff);
        expect(chunkDiff(" \n")).toEqual([]);
    });

    it("cuts between files, then between hunks", () => {
        const files = split(first + second, 60);
        expect(files.map(({ text }) => text)).toEqual([first, second]);
        expect(files.map(({ paths }) => paths)).toEqual([["a.ts"], ["b.ts"]]);

        const header = "--- a/a.ts\n+++ b/a.ts\n";
        const hunks = [
            "@@ -1,2 +1,2 @@ top\n one\n-two\n+2\n",
            "@@ -9,2 +9,2 @@ end\n nine\n-ten\n+10\n",
        ];
        const chunks = split(header + hunks.join(""), 60);

        expect(chunks.map(({ text }) => text)).toEqual(
            hunks.map((hunk) => header + hunk),
        );
        expect(chunks[1]).toMatchObject({
            start: header.length + hunks[0]!.length,
            paths: ["a.ts"],
        });
    });

    it("counts the lines again when it cuts a hunk", () => {
        const diff =
            "--- a/a.ts\n+++ b/a.ts\n@@ -5,4 +5,5 @@ run()\n five\n-six\n+6\n seven\n eight\n+9\n";

        expect(split(diff, 66).map(({ text }) => text)).toEqual([
            "--- a/a.ts\n+++ b/a.ts\n@@ -5,3 +5,3 @@ run()\n five\n-six\n+6\n seven\n",
            "--- a/a.ts\n+++ b/a.ts\n@@ -8 +8,2 @@ run()\n eight\n+9\n",
        ]);
    });

    it("numbers a side with no lines as git does", () => {
        const added =
            "--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1,4 @@\n+aaaa\n+bbbb\n+cccc\n+dddd\n";
        expect(
            split(added, 55).map(({ text }) => text.split("\n").slice(2, -1)),
        ).toEqual([
            ["@@ -0,0 +1,2 @@", "+aaaa", "+bbbb"],
            ["@@ -0,0 +3,2 @@", "+cccc", "+dddd"],
        ]);

        const removed =
            "--- a/a.ts\n+++ /dev/null\n@@ -1,4 +0,0 @@\n-aaaa\n-bbbb\n-cccc\n-dddd\n";
        const chunks = split(removed, 55);
        expect(chunks.map(({ text }) => text.split("\n")[2])).toEqual([
            "@@ -1,2 +0,0 @@",
            "@@ -3,2 +0,0 @@",
        ]);
        expect(chunks[1]?.paths).toEqual(["a.ts"]);
    });

    it("writes a line that does not fit as several lines", () => {
        const line = "one two three four five six seven eight";
        const diff = `--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-x\n+${line}\n\\ No newline at end of file\n`;
        const chunks = split(diff, 70);
        const added = chunks
            .flatMap(({ text }) => text.split("\n").slice(3))
            .filter((text) => text.startsWith("+"));

        expect(added.length).toBeGreaterThan(1);
        expect(added.map((text) => text.slice(1)).join("")).toBe(line);
        expect(added[0]).toMatch(/ $/);
        expect(chunks.at(-1)?.text).toContain("\n\\ No newline");
        expect(chunks.filter(({ text }) => text.includes("\\"))).toHaveLength(
            1,
        );
        expectWholeCover(diff, chunks, 70);
    });

    it("keeps Windows line ends", () => {
        const diff =
            "--- a/a.ts\r\n+++ b/a.ts\r\n@@ -1,3 +1,3 @@\r\n one\r\n\r\n-3\r\n+three and a long word\r\n";
        const chunks = split(diff, 56);

        expect(chunks.length).toBeGreaterThan(1);
        for (const { text } of chunks) {
            expect(text.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
        }
        expectWholeCover(diff, chunks, 56);
    });

    it("reads renames, binary files and commit messages", () => {
        const diff = [
            "commit 1234567",
            "",
            "    Rename the module",
            "",
            "diff --git a/old.ts b/new.ts",
            "similarity index 100%",
            "rename from old.ts",
            "rename to new.ts",
            "",
            "commit 89abcde",
            "",
            "    Add an icon",
            "",
            "diff --git a/icon.png b/icon.png",
            "new file mode 100644",
            "index 0000000..1111111",
            "GIT binary patch",
            "literal 3",
            "Kc$_^Q;Q#;t",
            "",
            "diff --git a/c.png b/c.png",
            "index 1111111..2222222 100644",
            "Binary files a/c.png and b/c.png differ",
            "",
        ].join("\n");
        const [chunk] = split(diff, 5_000);
        expect(chunk).toMatchObject({
            text: diff,
            paths: ["new.ts", "icon.png", "c.png"],
        });

        const chunks = split(diff, 130);
        expect(chunks.map(({ paths }) => paths)).toEqual([
            ["new.ts"],
            [],
            ["icon.png"],
            ["c.png"],
        ]);
        expectWholeCover(diff, chunks, 130);
    });

    it("repeats the header for the lines of a binary patch", () => {
        const diff = `diff --git a/a.bin b/a.bin\nindex 1..2 100644\nGIT binary patch\nliteral 99\n${"zabc\n".repeat(20)}\n`;
        const chunks = split(diff, 120);

        expect(chunks.length).toBeGreaterThan(1);
        for (const { text } of chunks) {
            expect(text).toMatch(/^diff --git a\/a.bin b\/a.bin\nindex/);
        }
        expectWholeCover(diff, chunks, 120);
    });

    it("counts the lines of a merge for each parent", () => {
        const header = "diff --cc a.ts\nindex 1,2..3\n--- a/a.ts\n+++ b/a.ts\n";
        const diff = `${header}@@@ -1,4 -1,5 +1,5 @@@ run()\n  one\n- two\n -2\n++both\n  six\n+ odd\n  end\n`;

        expect(split(diff, 200).map(({ text }) => text)).toEqual([diff]);
        expect(split(diff, 100).map(({ text }) => text)).toEqual([
            `${header}@@@ -1,2 -1,2 +1 @@@ run()\n  one\n- two\n -2\n`,
            `${header}@@@ -3 -3,2 +2,3 @@@ run()\n++both\n  six\n+ odd\n`,
            `${header}@@@ -4 -5 +5 @@@ run()\n  end\n`,
        ]);
        expect(split(diff, 100)[0]?.paths).toEqual(["a.ts"]);
    });

    it("reads a patch with no file header", () => {
        expect(split("@@ -1 +1 @@\n-1\n+2\n@@ -9 +9 @@\n-1\n+2", 20)).toEqual([
            {
                text: "@@ -1 +1 @@\n-1\n+2\n",
                paths: [],
                start: 0,
                end: 18,
                tokenCount: 18,
            },
            {
                text: "@@ -9 +9 @@\n-1\n+2",
                paths: [],
                start: 18,
                end: 35,
                tokenCount: 17,
            },
        ]);
    });

    it("keeps the lines that Subversion and diff -r write with their file", () => {
        const file = `Index: a.ts\n${"=".repeat(67)}\n${first}`;
        const other = `diff -ru a/b.ts b/b.ts\n${second}`;

        expect(split(file + other, 130).map(({ text }) => text)).toEqual([
            file,
            other,
        ]);
    });

    it("keeps a hunk with no lines and one that is cut short", () => {
        const diff = `--- a/a.ts\n+++ b/a.ts\n@@ -1,3 +1,3 @@\n@@ -9,9 +9,9 @@\n one\ndiff --git a/b.ts b/b.ts\n${second}`;

        expect(split(diff, 5_000)[0]?.text).toContain(
            "@@ -1,3 +1,3 @@\n@@ -9 +9 @@\n one\ndiff --git",
        );
        expectWholeCover(diff, split(diff, 90), 90);
    });

    it("splits text that is no diff between its lines", () => {
        expect(split("one\ntwo\nthree", 8).map(({ text }) => text)).toEqual([
            "one\ntwo\n",
            "three",
        ]);
    });

    it("throws when the header leaves no room", () => {
        for (const diff of [
            first,
            "diff --git a/old.ts b/new.ts\nrename from old.ts\n",
        ]) {
            expect(() => split(diff, 20)).toThrow(
                new RangeError(
                    "chunkDiff: maxTokens must be at least the token count of the header of a file with one character of a line, received 20",
                ),
            );
        }
        expect(() => split(first, 0)).toThrow(
            "chunkDiff: maxTokens must be a positive integer, received 0",
        );
    });

    it("gives chunks that apply one after another", () => {
        const oldLines = Array.from({ length: 400 }, (_, i) => `line ${i}`);
        const newLines = oldLines.flatMap((line, index) => {
            if (index % 17 === 0) return [];
            if (index % 11 === 0) return [`${line} changed`, "added"];
            return [line];
        });
        const oldText = `${oldLines.join("\n")}\n`;
        const newText = `${newLines.join("\n")}\n`;
        const diff = formatUnifiedDiff({
            first: oldText,
            second: newText,
        });
        const chunks = split(diff, 300);
        expect(chunks.length).toBeGreaterThan(10);
        expectWholeCover(diff, chunks, 300);

        // Applied from the last to the first, so the old numbers stay right.
        let text = oldText;
        for (const chunk of [...chunks].reverse()) {
            const [file] = parseUnifiedDiff(chunk.text);
            expect(file?.brokenHunkIndex).toBeUndefined();
            const result = applyUnifiedDiff({ text, patch: chunk.text });
            expect(result.applied).toBe(true);
            if (result.applied) text = result.text;
        }
        expect(text).toBe(newText);
    });

    it("splits a long file in one pass", () => {
        const lines = Array.from({ length: 50_000 }, (_, i) => `+line ${i}\n`);
        const diff = `--- /dev/null\n+++ b/a.ts\n@@ -0,0 +1,50000 @@\n${lines.join("")}`;
        const chunks = split(diff, 2_000);

        expect(chunks.length).toBeGreaterThan(200);
        expect(chunks.at(-1)?.end).toBe(diff.length);
    });

    it("reads a diff after a byte order mark", () => {
        const diff =
            "--- a/x\n+++ b/x\n@@ -1,6 +1,6 @@\n-a\n+b\n c\n d\n e\n f\n g\n";
        const options = {
            maxTokens: 12,
            countTokens: (text: string) => text.trim().split(/\s+/).length,
        };
        const plain = chunkDiff({ diff, ...options });
        const marked = chunkDiff({ diff: `\uFEFF${diff}`, ...options });

        expect(marked.map(({ text, paths }) => ({ text, paths }))).toEqual(
            plain.map(({ text, paths }) => ({ text, paths })),
        );
        expect(marked[0]?.start).toBe(0);
        expect(marked.at(-1)?.end).toBe(diff.length + 1);
    });
});

/** Checks that the chunks fit and that their parts cover the diff in order. */
function expectWholeCover(
    diff: string,
    chunks: ReturnType<typeof chunkDiff>,
    maxTokens: number,
): void {
    expect(
        chunks.map(({ start, end }) => diff.slice(start, end)).join(""),
    ).toBe(diff);
    for (const { text, tokenCount } of chunks) {
        expect(tokenCount).toBe(text.length);
        expect(tokenCount).toBeLessThanOrEqual(maxTokens);
    }
}
