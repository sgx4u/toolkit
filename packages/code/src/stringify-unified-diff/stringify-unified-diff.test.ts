import { describe, expect, it } from "vitest";
import { applyUnifiedDiff } from "../apply-unified-diff/apply-unified-diff.js";
import { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
import { parseUnifiedDiff } from "../parse-unified-diff/parse-unified-diff.js";
import type {
    UnifiedDiffFileType,
    UnifiedDiffHunkType,
} from "../parse-unified-diff/parse-unified-diff.type.js";
import { stringifyUnifiedDiff } from "./stringify-unified-diff.js";

const gitDiff = [
    "diff --git a/src/a.ts b/src/a.ts",
    "--- a/src/a.ts",
    "+++ b/src/a.ts",
    "@@ -1,3 +1,4 @@",
    " one",
    "+one and a half",
    " two",
    " three",
    "@@ -10,3 +11,3 @@ function later() {",
    " ten",
    "-eleven",
    "+11",
    " twelve",
    "diff --git a/new.txt b/new.txt",
    "new file mode 100644",
    "--- /dev/null",
    "+++ b/new.txt",
    "@@ -0,0 +1 @@",
    "+hello",
    "\\ No newline at end of file",
    "diff --git a/old.txt b/old.txt",
    "deleted file mode 100755",
    "--- a/old.txt",
    "+++ /dev/null",
    "@@ -1,2 +0,0 @@",
    "-a",
    "-b",
    "diff --git a/empty b/empty",
    "new file mode 100644",
    "diff --git a/run.sh b/run.sh",
    "old mode 100644",
    "new mode 100755",
    "diff --git a/from.md b/to.md",
    "rename from from.md",
    "rename to to.md",
    "diff --git a/base.md b/copy.md",
    "copy from base.md",
    "copy to copy.md",
    "--- a/base.md",
    "+++ b/copy.md",
    "@@ -1 +1 @@",
    "-x",
    "+y",
    "diff --git a/logo.png b/logo.png",
    "Binary files a/logo.png and b/logo.png differ",
    "diff --git a/icon.png b/icon.png",
    "new file mode 100644",
    "Binary files /dev/null and b/icon.png differ",
    "",
].join("\n");

describe("stringifyUnifiedDiff", () => {
    it("writes a git diff back byte for byte", () => {
        expect(stringifyUnifiedDiff(parseUnifiedDiff(gitDiff))).toBe(gitDiff);
    });

    it("writes the files a caller keeps", () => {
        const files = parseUnifiedDiff(gitDiff).filter(
            (file) => file.newPath === "run.sh",
        );
        expect(stringifyUnifiedDiff(files)).toBe(
            "diff --git a/run.sh b/run.sh\nold mode 100644\nnew mode 100755\n",
        );
        expect(stringifyUnifiedDiff([])).toBe("");
    });

    it("numbers the new side again when a hunk is dropped", () => {
        const [file] = parseUnifiedDiff(gitDiff);
        const patch = stringifyUnifiedDiff([
            { ...file!, hunks: file!.hunks.slice(1) },
        ]);
        expect(patch).toContain("@@ -10,3 +10,3 @@ function later() {\n");
    });

    it("counts the lines of an edited hunk", () => {
        const [file] = parseUnifiedDiff("@@ -5,2 +5,3 @@\n a\n-b\n+c\n+d\n");
        const [hunk] = file!.hunks;
        const lines = hunk!.lines.filter((line) => line.text !== "d");
        expect(
            stringifyUnifiedDiff([{ ...file!, hunks: [{ ...hunk!, lines }] }]),
        ).toBe("@@ -5,2 +5,2 @@\n a\n-b\n+c\n");
    });

    it("moves the start of a side that loses all of its lines", () => {
        const [file] = parseUnifiedDiff("@@ -5 +5,2 @@\n-a\n+b\n+c\n");
        const [hunk] = file!.hunks;
        const lines = hunk!.lines.filter((line) => line.type === "add");
        expect(
            stringifyUnifiedDiff([{ ...file!, hunks: [{ ...hunk!, lines }] }]),
        ).toBe("@@ -4,0 +5,2 @@\n+b\n+c\n");
    });

    it("writes the output of formatUnifiedDiff with git prefixes", () => {
        const first = "a\nb\nc";
        const second = "a\r\nB\nc\n";
        const files = parseUnifiedDiff(formatUnifiedDiff({ first, second }));
        const patch = stringifyUnifiedDiff(files)!;
        expect(patch.startsWith("--- a/first\n+++ b/second\n@@ ")).toBe(true);
        expect(parseUnifiedDiff(patch)).toStrictEqual(files);
        expect(applyUnifiedDiff({ text: first, patch })).toEqual({
            applied: true,
            text: second,
        });
    });

    it.each([
        ["spaces", "my file.txt", "diff --git a/my file.txt b/my file.txt\n"],
        [
            "letters outside ASCII",
            "café.txt",
            'diff --git "a/caf\\303\\251.txt" "b/caf\\303\\251.txt"\n',
        ],
        [
            "quotes, tabs and breaks",
            'q"\\\t\n\r\u0001',
            'diff --git "a/q\\"\\\\\\t\\n\\r\\001" "b/q\\"\\\\\\t\\n\\r\\001"\n',
        ],
    ])("quotes a path with %s as git does", (_name, path, header) => {
        const files = [makeFile({ oldPath: path, newPath: path })];
        const patch = stringifyUnifiedDiff(files)!;
        expect(patch.startsWith(header)).toBe(true);
        expect(parseUnifiedDiff(patch)).toStrictEqual(files);
    });

    it("ends a path with a space with a tab, as git does", () => {
        const file = makeFile({ oldPath: "a b", newPath: "a b" });
        expect(stringifyUnifiedDiff([file])).toContain(
            "--- a/a b\t\n+++ b/a b\t\n",
        );
    });

    it("writes the mode 100644 for a new or deleted file without one", () => {
        expect(
            stringifyUnifiedDiff([
                {
                    oldPath: undefined,
                    newPath: "n",
                    isNewFile: true,
                    hunks: [],
                },
                {
                    oldPath: "d",
                    newPath: undefined,
                    isDeletedFile: true,
                    hunks: [],
                },
            ]),
        ).toBe(
            "diff --git a/n b/n\nnew file mode 100644\ndiff --git a/d b/d\ndeleted file mode 100644\n",
        );
    });

    it.each<[string, UnifiedDiffFileType[]]>([
        ["a broken hunk", parseUnifiedDiff("@@ -1,5 +1,9 @@\n-a\n+b\n")],
        ["a line with a line break", [withLines("-a\nx", "+b")]],
        ["a hunk without a change", [withLines(" a")]],
        ["a hunk without a line", [withLines()]],
        [
            "a line after the end of its side",
            [
                makeFile({
                    hunks: [
                        makeHunk([
                            {
                                type: "add",
                                text: "a",
                                noNewlineAtEndOfFile: true,
                            },
                            { type: "add", text: "b" },
                        ]),
                    ],
                }),
            ],
        ],
        [
            "a file with nothing to state",
            [makeFile({ oldPath: "a", newPath: "a", hunks: [] })],
        ],
        [
            "several files, one without paths",
            [withLines("-a", "+b"), withLines("-c", "+d")],
        ],
        [
            "a first file without paths before another",
            [withLines("-a", "+b"), makeFile({ oldPath: "a", newPath: "a" })],
        ],
        [
            "a rename with an edited path only",
            [
                makeFile({
                    oldPath: "a",
                    newPath: "c",
                    renameFrom: "a",
                    renameTo: "b",
                }),
            ],
        ],
        [
            "a binary file with hunks",
            [makeFile({ oldPath: "a", newPath: "a", isBinary: true })],
        ],
        [
            "a new file with an old path",
            [makeFile({ oldPath: "a", newPath: "a", isNewFile: true })],
        ],
        [
            "a deleted file with a new path",
            [makeFile({ oldPath: "a", newPath: "a", isDeletedFile: true })],
        ],
        ["a mode without a path", [makeFile({ newMode: "100755" })]],
        ["a lone surrogate", [makeFile({ oldPath: "\uD800", newPath: "b" })]],
        [
            "a path that ends in a space",
            [{ ...withLines("-a", "+b"), oldPath: "t ", newPath: "t " }],
        ],
        [
            "a binary pair with a new path that holds ` b/`",
            [
                makeFile({
                    oldPath: "o",
                    newPath: "m b/n",
                    isBinary: true,
                }),
            ],
        ],
    ])("returns undefined for %s", (_name, files) => {
        expect(stringifyUnifiedDiff(files)).toBeUndefined();
    });

    it("handles a long hunk and many files in time", () => {
        const hunk = makeHunk(
            Array.from({ length: 100_000 }, () => ({
                type: "add" as const,
                text: "a",
            })),
        );
        const files = Array.from({ length: 5000 }, (_value, index) =>
            makeFile({ oldPath: `f${index}`, newPath: `f${index}` }),
        );
        const started = performance.now();
        expect(
            stringifyUnifiedDiff([makeFile({ hunks: [hunk] })]),
        ).toBeDefined();
        expect(stringifyUnifiedDiff(files)).toBeDefined();
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("writes a file with two paths after a file without hunks", () => {
        const files = parseUnifiedDiff(
            "Binary files old/b.bin and new/b.bin differ\ndiff -ru old/y new/y\n--- old/y\n+++ new/y\n@@ -1 +1 @@\n-1\n+2\n",
        );
        const text = stringifyUnifiedDiff(files);

        expect(files).toHaveLength(2);
        expect(parseUnifiedDiff(text ?? "")).toEqual(files);
    });
});

/** A file without paths that changes one line, with the given fields. */
function makeFile(
    fields: Partial<UnifiedDiffFileType> = {},
): UnifiedDiffFileType {
    return {
        oldPath: undefined,
        newPath: undefined,
        hunks: [
            makeHunk([
                { type: "remove", text: "a" },
                { type: "add", text: "b" },
            ]),
        ],
        ...fields,
    };
}

/** A hunk at line 1 with the given lines. */
function makeHunk(lines: UnifiedDiffHunkType["lines"]): UnifiedDiffHunkType {
    return {
        oldStart: 1,
        oldLines: 1,
        newStart: 1,
        newLines: 1,
        heading: "",
        lines,
    };
}

/** A file without paths whose one hunk has these marked lines. */
function withLines(...marked: string[]): UnifiedDiffFileType {
    const types = { " ": "context", "+": "add", "-": "remove" } as const;

    return makeFile({
        hunks: [
            makeHunk(
                marked.map((line) => ({
                    type: types[line.charAt(0) as keyof typeof types],
                    text: line.slice(1),
                })),
            ),
        ],
    });
}
