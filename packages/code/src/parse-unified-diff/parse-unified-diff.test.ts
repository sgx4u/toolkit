import { describe, expect, it } from "vitest";
import { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
import { parseUnifiedDiff } from "./parse-unified-diff.js";

describe("parseUnifiedDiff", () => {
    it("stays linear on long git headers and tab-filled paths", () => {
        // A `\r` the line keeps makes a backtracking pattern retry from
        // every ` b/` or tab, which took seconds before.
        const header = `diff --git a/ ${"b/ ".repeat(50_000)}\r`;
        const path = `--- a/x${"\t".repeat(100_000)}\r\n+++ b/x\n`;
        const started = performance.now();
        expect(parseUnifiedDiff(header)).toHaveLength(1);
        expect(parseUnifiedDiff(path)[0]?.oldPath).toBe("x");
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it("reads a removed line that starts with two dashes", () => {
        const patch = [
            "diff --git a/query.sql b/query.sql",
            "index 4f26a2a..e181f6d 100644",
            "--- a/query.sql",
            "+++ b/query.sql",
            "@@ -1,2 +1,2 @@",
            "--- old comment",
            "+-- new comment",
            " SELECT 1;",
            "",
        ].join("\n");
        const files = parseUnifiedDiff(patch);
        expect(files).toHaveLength(1);
        expect(files[0]?.hunks[0]?.lines).toEqual([
            { type: "remove", text: "-- old comment" },
            { type: "add", text: "-- new comment" },
            { type: "context", text: "SELECT 1;" },
        ]);
    });

    it("reads formatUnifiedDiff output", () => {
        const patch = formatUnifiedDiff({ first: "a\nb\n", second: "a\nc\n" });
        const files = parseUnifiedDiff(patch);
        expect(files).toHaveLength(1);
        expect(files[0]?.oldPath).toBe("first");
        expect(files[0]?.newPath).toBe("second");
        expect(files[0]?.hunks[0]?.lines).toEqual([
            { type: "context", text: "a" },
            { type: "remove", text: "b" },
            { type: "add", text: "c" },
        ]);
    });

    it("reads git headers, renames, binary files and omitted counts", () => {
        const patch = [
            "diff --git a/old.txt b/new.txt",
            "similarity index 90%",
            "rename from old.txt",
            "rename to new.txt",
            "--- a/old.txt",
            "+++ b/new.txt",
            "@@ -1 +1 @@",
            "-a",
            "+b",
            "diff --git a/img.bin b/img.bin",
            "new file mode 100644",
            "Binary files /dev/null and b/img.bin differ",
            "",
        ].join("\n");
        const files = parseUnifiedDiff(patch);
        expect(files[0]?.renameFrom).toBe("old.txt");
        expect(files[0]?.renameTo).toBe("new.txt");
        expect(files[0]?.hunks[0]?.oldLines).toBe(1);
        expect(files[1]?.isBinary).toBe(true);
        expect(files[1]?.isNewFile).toBe(true);
    });

    it("returns an empty list for text that is not a diff", () => {
        expect(parseUnifiedDiff("hello")).toEqual([]);
        expect(parseUnifiedDiff("")).toEqual([]);
    });

    it("keeps a missing final newline on the line it follows", () => {
        const files = parseUnifiedDiff(
            "--- a\n+++ b\n@@ -1 +1 @@\n-a\n\\ No newline at end of file\n+b\n\\ No newline at end of file\n",
        );
        expect(files[0]?.hunks[0]?.lines[0]?.noNewlineAtEndOfFile).toBe(true);
        expect(files[0]?.hunks[0]?.lines[1]?.noNewlineAtEndOfFile).toBe(true);
    });

    it("decodes octal git path bytes as UTF-8", () => {
        const files = parseUnifiedDiff(
            'diff --git "a/utf8-\\346\\226\\207\\344\\273\\266.txt" "b/utf8-\\346\\226\\207\\344\\273\\266.txt"\n--- "a/utf8-\\346\\226\\207\\344\\273\\266.txt"\n+++ "b/utf8-\\346\\226\\207\\344\\273\\266.txt"\n@@ -1 +1 @@\n-a\n+b\n',
        );
        expect(files[0]?.oldPath).toBe("utf8-文件.txt");
        expect(files[0]?.newPath).toBe("utf8-文件.txt");
        expect(() =>
            parseUnifiedDiff(
                'diff --git "a/bad-\\377.txt" "b/bad-\\377.txt"\n--- "a/bad-\\377.txt"\n+++ "b/bad-\\377.txt"\n@@ -1 +1 @@\n-a\n+b\n',
            ),
        ).not.toThrow();
    });

    it("reads the letters git writes for control characters in a path", () => {
        const [file] = parseUnifiedDiff(
            'diff --git "a/bell\\a" "b/bell\\a"\nold mode 100644\nnew mode 100755\n',
        );
        expect(file).toMatchObject({
            oldPath: "bell\u0007",
            newPath: "bell\u0007",
        });
    });

    it("keeps a carriage return in the line text", () => {
        const files = parseUnifiedDiff(
            "--- first\n+++ second\n@@ -1 +1 @@\n-a\rb\rc\n+a\rX\rc\n",
        );
        expect(files[0]?.hunks[0]?.lines).toEqual([
            { type: "remove", text: "a\rb\rc" },
            { type: "add", text: "a\rX\rc" },
        ]);
    });

    it("reads a diff whose own lines end with CRLF", () => {
        const files = parseUnifiedDiff(
            "--- first\r\n+++ second\r\n@@ -1 +1 @@\r\n-a\r\n+b\r\n",
        );
        expect(files[0]?.hunks[0]?.lines).toEqual([
            { type: "remove", text: "a" },
            { type: "add", text: "b" },
        ]);
    });
});

describe("parseUnifiedDiff with a patch of hunks only", () => {
    it("reads one file without paths", () => {
        const files = parseUnifiedDiff("@@ -1 +1 @@\n-a\n+b\n");
        expect(files).toHaveLength(1);
        expect(files[0]?.oldPath).toBeUndefined();
        expect(files[0]?.hunks[0]?.lines).toHaveLength(2);
        expect(parseUnifiedDiff("note\n@@ -1 +1 @@\n-a\n+b\n")).toEqual([]);
        expect(parseUnifiedDiff("@@ @@\n")).toEqual([]);
    });
});

describe("parseUnifiedDiff paths of git diff", () => {
    const parse = (header: string, ...rest: string[]): unknown =>
        parseUnifiedDiff([`diff --git ${header}`, ...rest, ""].join("\n"))[0];

    it("has no path on the missing side of an added or deleted file", () => {
        expect(
            parse(
                "a/i.bin b/i.bin",
                "new file mode 100644",
                "Binary files /dev/null and b/i.bin differ",
            ),
        ).toMatchObject({ oldPath: undefined, newPath: "i.bin" });
        expect(parse("a/e b/e", "deleted file mode 100644")).toMatchObject({
            oldPath: "e",
            newPath: undefined,
        });
    });

    it.each([
        ['"a/caf\\303\\251.txt" b/cafe.txt', "café.txt", "cafe.txt"],
        ['a/cafe.txt "b/caf\\303\\251.txt"', "cafe.txt", "café.txt"],
        ['"a/a\\tb" "b/c d\\t"', "a\tb", "c d\t"],
    ])("reads a quoted path: %s", (header, oldPath, newPath) => {
        expect(parse(header, "similarity index 90%")).toMatchObject({
            oldPath,
            newPath,
        });
    });
});

describe("parseUnifiedDiff with binary files of diff -ru", () => {
    const text =
        "diff -ru old/a new/a\n--- old/a\n+++ new/a\n@@ -1 +1 @@\n-a\n+b\n";
    const binary = "Binary files old/x and y.bin and new/x and y.bin differ\n";

    it.each([
        ["before", binary + text, 0],
        ["after", text + binary, 1],
        ["between", text + binary + text, 1],
    ])("lists one %s the text files", (_name, patch, position) => {
        const files = parseUnifiedDiff(patch);
        expect(files[position]).toEqual({
            oldPath: "old/x and y.bin",
            newPath: "new/x and y.bin",
            hunks: [],
            isBinary: true,
        });
        expect(files.filter((file) => file.isBinary === true)).toHaveLength(1);
    });

    it("skips a line that names one file only, or has another end", () => {
        expect(parseUnifiedDiff("Binary files x differ\n")).toEqual([]);
        expect(parseUnifiedDiff("Binary files x and y are here\n")).toEqual([]);
    });
});

describe("parseUnifiedDiff paths with other git prefixes", () => {
    const modes = "old mode 100644\nnew mode 100755\n";

    it.each([
        ["a/x a/x", "a/x", "a/x"],
        ["c/y c/y", "c/y", "c/y"],
        ["e e", "e", "e"],
        ["my file my file", "my file", "my file"],
        ["c/a/x i/a/x", "a/x", "a/x"],
        ["i/w/x w/w/x", "w/x", "w/x"],
        ["w/x o/x", "x", "x"],
    ])("reads `%s`", (header, oldPath, newPath) => {
        const [file] = parseUnifiedDiff(`diff --git ${header}\n${modes}`);
        expect(file).toMatchObject({ oldPath, newPath });
    });

    it("reads a path up to its tab, with the spaces in it", () => {
        const [file] = parseUnifiedDiff(
            "--- a/my file\t2026-01-01\n+++ b/my file\t2026-01-02\n@@ -1 +1 @@\n-a\n+b\n",
        );
        expect(file).toMatchObject({ oldPath: "my file", newPath: "my file" });
    });

    it("keeps two starts that are no pair of prefixes", () => {
        const [file] = parseUnifiedDiff(`diff --git c/x 1/x\n${modes}`);
        expect(file?.oldPath).not.toBe("x");
    });

    it("strips them on the --- and +++ lines of the same file", () => {
        const [file] = parseUnifiedDiff(
            "diff --git c/x w/x\n--- c/x\n+++ w/x\n@@ -1 +1 @@\n-a\n+b\n",
        );
        expect(file).toMatchObject({ oldPath: "x", newPath: "x" });
    });

    it("keeps real folders of a diff that git did not write", () => {
        const [file] = parseUnifiedDiff(
            "--- c/x\n+++ w/x\n@@ -1 +1 @@\n-a\n+b\n",
        );
        expect(file).toMatchObject({ oldPath: "c/x", newPath: "w/x" });
    });

    it("keeps real folders of a rename without prefixes", () => {
        const [file] = parseUnifiedDiff(
            "diff --git c/x w/y\nrename from c/x\nrename to w/y\n--- c/x\n+++ w/y\n@@ -1 +1 @@\n-a\n+b\n",
        );
        expect(file).toMatchObject({ oldPath: "c/x", newPath: "w/y" });
    });
});

describe("parseUnifiedDiff with the output of git", () => {
    const hunk = "@@ -1 +1 @@\n-a\n+b\n";
    const file = `diff --git a/x b/x\n--- a/x\n+++ b/x\n${hunk}`;
    const hash = "9318c2146eb8f0d4e5488f5956fb3f0142b62c01";
    const summary = (text: string): unknown[] =>
        parseUnifiedDiff(text).map((entry) => [
            entry.newPath,
            entry.hunks.length,
            entry.brokenHunkIndex,
        ]);
    const clean = [
        ["x", 1, undefined],
        ["x", 1, undefined],
    ];

    it.each([
        [
            "format-patch without a signature",
            `\nFrom ${hash} Mon Sep 17 00:00:00 2001\nSubject: two\n\n- bullet\n+plus\n---\n x | 2 +-\n\n`,
        ],
        [
            "log --stat -p",
            `\ncommit ${hash}\n\n    - three\n---\n x | 2 +-\n\n`,
        ],
        ["log -p --format=%B", "two\n\n- bullet\n+plus\n\n\n"],
        ["a quoted hunk in a mail", `\nFrom ${hash} x\n@@ -9 +9 @@\n-q\n`],
    ])("keeps message text out of the files: %s", (_name, between) => {
        expect(summary(file + between + file)).toEqual(clean);
    });

    it("keeps message text out after a file with no hunk", () => {
        const rename = "diff --git a/o b/n\nrename from o\nrename to n\n";
        expect(summary(`${rename}two\n\n- bullet\n\n${file}`)).toEqual([
            ["n", 0, undefined],
            ["x", 1, undefined],
        ]);
    });

    it.each([
        ["right after the hunk", `${file}- bullet\n\n${file}`],
        ["after a mangled header", `${file}@ -3 +3 @\n-c\n${file}`],
        ["before a later hunk", `${file}note\n-c\n@@ -5 +5 @@\n-e\n+f\n`],
    ])("marks changed lines %s", (_name, text) => {
        expect(parseUnifiedDiff(text)[0]?.brokenHunkIndex).toBe(0);
    });

    it("skips a combined diff and reads the next file", () => {
        const combined = (path: string): string =>
            `diff --cc ${path}\nindex 1,2..0\n--- a/${path}\n+++ b/${path}\n@@@ -1 -1 +1,3 @@@\n++<<<<<<< HEAD\n --- y\n++>>>>>>> other\n`;
        const text = combined("c") + combined("d") + file;
        expect(summary(text)).toEqual([
            ["c", 0, 0],
            ["d", 0, 0],
            ["x", 1, undefined],
        ]);
    });

    it.each([
        ["old mode 100644\nnew mode 100755\n"],
        ["Binary files a/plan b/i.png and b/plan b/i.png differ\n"],
    ])("reads a folder name that ends in ` b`: %s", (lines) => {
        const [entry] = parseUnifiedDiff(
            `diff --git a/plan b/i.png b/plan b/i.png\n${lines}`,
        );
        expect(entry).toMatchObject({
            oldPath: "plan b/i.png",
            newPath: "plan b/i.png",
        });
    });

    it.each(["rename", "copy"])(
        "takes the paths of a %s from its lines",
        (word) => {
            const [entry] = parseUnifiedDiff(
                `diff --git a/plan b/n b/plan b/m\nsimilarity index 100%\n${word} from plan b/n\n${word} to plan b/m\n`,
            );
            expect(entry).toMatchObject({
                oldPath: "plan b/n",
                newPath: "plan b/m",
            });
        },
    );

    it("stays linear on long text after a git file", () => {
        const started = performance.now();
        expect(parseUnifiedDiff(file + "note\n".repeat(100_000))).toHaveLength(
            1,
        );
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it("reads on while one side of a hunk still needs a line", () => {
        const [file] = parseUnifiedDiff("@@ -1 +1,2 @@\n+x\n+y\n+z\n a\n");

        expect(file?.hunks[0]?.lines.map((line) => line.type)).toEqual([
            "add",
            "add",
            "add",
            "context",
        ]);
        expect(file?.brokenHunkIndex).toBeUndefined();
    });

    it("reads the output of git diff -R", () => {
        const diff = [
            "diff --git b/n.txt a/a file.txt",
            "similarity index 100%",
            "rename from n.txt",
            "rename to a file.txt",
            "diff --git b/b.bin a/b.bin",
            "index 8835708..bdc955b 100644",
            "Binary files b/b.bin and a/b.bin differ",
            "diff --git b/empty a/empty",
            "deleted file mode 100644",
            "index e69de29..0000000",
            "diff --git b/s.sh a/s.sh",
            "old mode 100755",
            "new mode 100644",
            "diff --git b/x.txt a/x.txt",
            "index 879de50..814f4a4 100644",
            "--- b/x.txt",
            "+++ a/x.txt",
            "@@ -1,2 +1,2 @@",
            " one",
            "-TWO",
            "+two",
            "",
        ].join("\n");

        expect(
            parseUnifiedDiff(diff).map((file) => [file.oldPath, file.newPath]),
        ).toEqual([
            ["n.txt", "a file.txt"],
            ["b.bin", "b.bin"],
            ["empty", undefined],
            ["s.sh", "s.sh"],
            ["x.txt", "x.txt"],
        ]);
    });

    it("reads the mnemonic prefixes of git diff --no-index", () => {
        const diff = [
            "diff --git 1/d2/e 2/d2/e",
            "new file mode 100644",
            "index 0000000..e69de29",
            "diff --git 1/d1/f 2/d2/f",
            "index d00491f..0cfbf08 100644",
            "--- 1/d1/f",
            "+++ 2/d2/f",
            "@@ -1 +1 @@",
            "-1",
            "+2",
            "",
        ].join("\n");

        expect(
            parseUnifiedDiff(diff).map((file) => [file.oldPath, file.newPath]),
        ).toEqual([
            [undefined, "d2/e"],
            ["d1/f", "d2/f"],
        ]);
        expect(
            parseUnifiedDiff(
                "diff --git 2/d2/f 1/d1/f\n--- 2/d2/f\n+++ 1/d1/f\n@@ -1 +1 @@\n-2\n+1\n",
            )[0],
        ).toMatchObject({ oldPath: "d2/f", newPath: "d1/f" });
    });

    it.each([
        ["rename", "a/config.ts", "src/config.ts"],
        ["copy", "a/x.ts", "y.ts"],
        ["rename", "c d/e b/f.txt", "b/y"],
    ])("keeps the paths of a %s from %s without prefixes", (kind, from, to) => {
        const patch = [
            `diff --git ${from} ${to}`,
            "similarity index 61%",
            `${kind} from ${from}`,
            `${kind} to ${to}`,
            `--- ${from}`,
            `+++ ${to}`,
            "@@ -1 +1 @@",
            "-a",
            "+b",
            "",
        ].join("\n");
        expect(parseUnifiedDiff(patch)).toMatchObject([
            { oldPath: from, newPath: to, hunks: [{}] },
        ]);
    });

    it("reads a patch after a byte order mark", () => {
        const patch = "--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n";

        expect(parseUnifiedDiff(`\uFEFF${patch}`)).toEqual(
            parseUnifiedDiff(patch),
        );
    });
});

describe("parseUnifiedDiff on hunks that lost empty lines", () => {
    /** A hunk that lost `count` empty lines at its end. */
    const hunk = (count: number) => `@@ -1,${count + 1} +1,${count} @@\n-a\n`;

    it.each([
        ["one line", [1], [false]],
        ["one hunk at the limit", [1000], [false]],
        ["one hunk past it", [1001], [true]],
        ["hunks that add up to it", [600, 400], [false, false]],
        ["hunks that add up past it", [600, 401], [false, true]],
    ])("adds back 1,000 lines in one diff: %s", (_name, counts, broken) => {
        const files = parseUnifiedDiff(
            counts
                .map(
                    (count) =>
                        `diff --git a/x b/x\n--- a/x\n+++ b/x\n${hunk(count)}`,
                )
                .join(""),
        );
        expect(files.map((file) => file.brokenHunkIndex !== undefined)).toEqual(
            broken,
        );
    });

    it.each(["note\n", "+b\n", "\\ No newline at end of file\n"])(
        "marks a short hunk that %j follows",
        (next) => {
            const [file] = parseUnifiedDiff(`${hunk(2)}${next}`);
            expect(file?.brokenHunkIndex).toBe(0);
        },
    );

    it("stays small for many hunks with huge counts", () => {
        const [file] = parseUnifiedDiff(hunk(1000).repeat(100_000));
        const lines = file!.hunks.reduce((sum, h) => sum + h.lines.length, 0);
        expect(lines).toBeLessThanOrEqual(101_000);
    });
});
