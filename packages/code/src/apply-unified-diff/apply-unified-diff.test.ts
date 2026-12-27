import { describe, expect, it } from "vitest";
import { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
import { parseUnifiedDiff } from "../parse-unified-diff/parse-unified-diff.js";
import { applyUnifiedDiff } from "./apply-unified-diff.js";
import { revertUnifiedDiff } from "../revert-unified-diff/revert-unified-diff.js";

describe("applyUnifiedDiff", () => {
    it("applies a removed line that starts with two dashes", () => {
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
        expect(
            applyUnifiedDiff({ text: "-- old comment\nSELECT 1;\n", patch }),
        ).toEqual({ applied: true, text: "-- new comment\nSELECT 1;\n" });
        const first = "-- a\n-- b\nx\n";
        const second = "-- c\nx\n";
        expect(
            applyUnifiedDiff({
                text: first,
                patch: formatUnifiedDiff({ first, second }),
            }),
        ).toEqual({ applied: true, text: second });
    });

    it("round-trips formatUnifiedDiff for many line arrays", () => {
        for (let seed = 1; seed <= 40; seed += 1) {
            const first = randomLines(seed);
            const second = seed % 5 === 0 ? first : randomLines(seed + 99);
            for (const contextLines of [0, 1, 3]) {
                const patch = formatUnifiedDiff({
                    first,
                    second,
                    contextLines,
                });
                const result = applyUnifiedDiff({ text: first, patch });
                expect(result).toEqual({ applied: true, text: second });
            }
        }
    });

    it("round-trips lines that contain a carriage return", () => {
        const first = "a\rb\rc";
        const second = "a\rX\rc";
        const patch = formatUnifiedDiff({ first, second });
        expect(applyUnifiedDiff({ text: first, patch })).toEqual({
            applied: true,
            text: second,
        });
        expect(
            applyUnifiedDiff({
                text: "a\r",
                patch: formatUnifiedDiff({ first: "a\r", second: "a\r\n" }),
            }),
        ).toEqual({ applied: true, text: "a\r\n" });
    });

    it("keeps each original line ending", () => {
        const text = "a\r\nb\nc\r\n";
        const patch = formatUnifiedDiff({
            first: text,
            second: "a\r\nB\nc\r\n",
        });
        expect(applyUnifiedDiff({ text, patch })).toEqual({
            applied: true,
            text: "a\r\nB\nc\r\n",
        });
    });

    it("finds a hunk whose line number is wrong", () => {
        const text = "keep\na\nb\nc\n";
        const patch = "--- first\n+++ second\n@@ -1,2 +1,2 @@\n a\n-b\n+B\n";
        expect(applyUnifiedDiff({ text, patch })).toEqual({
            applied: true,
            text: "keep\na\nB\nc\n",
        });
    });

    it("treats an empty or whitespace-only patch as a no-op", () => {
        expect(applyUnifiedDiff({ text: "keep\n", patch: "" })).toEqual({
            applied: true,
            text: "keep\n",
        });
        expect(applyUnifiedDiff({ text: "keep\n", patch: "  \n\t" })).toEqual({
            applied: true,
            text: "keep\n",
        });
        expect(
            applyUnifiedDiff({
                text: "same\n",
                patch: formatUnifiedDiff({ first: "same\n", second: "same\n" }),
            }),
        ).toEqual({ applied: true, text: "same\n" });
    });

    it("fails a multi-file patch and a hunk that does not fit", () => {
        expect(
            applyUnifiedDiff({
                text: "a\n",
                patch: "--- a\n+++ b\n@@ -1 +1 @@\n-a\n+b\n--- c\n+++ d\n@@ -1 +1 @@\n-c\n+d\n",
            }),
        ).toEqual({ applied: false, hunkIndex: 0 });
        expect(
            applyUnifiedDiff({
                text: "zzz\n",
                patch: "--- a\n+++ b\n@@ -1 +1 @@\n-a\n+b\n",
            }),
        ).toEqual({ applied: false, hunkIndex: 0 });
    });
});

/** A short deterministic text of lines, with or without a final newline. */
function randomLines(seed: number): string {
    const alphabet = ["a", "b", "c", "keep", "a\rb", "x\ry"];
    const endings = ["\n", "\r\n"];
    let value = seed * 17 + 3;
    const count = (value % 5) + 1;
    let body = "";
    for (let index = 0; index < count; index += 1) {
        value = (value * 33 + 7) % 997;
        body += alphabet[value % alphabet.length] as string;
        if (index < count - 1 || seed % 2 === 0) {
            value = (value * 33 + 7) % 997;
            body += endings[value % endings.length] as string;
        }
    }

    return body;
}

describe("applyUnifiedDiff with a patch that is not clean", () => {
    const text = "a\nb\nc\nd\n";
    const apply = (patch: string): unknown => applyUnifiedDiff({ text, patch });
    const body = " a\n-b\n+B\n-c\n+C\n d\n";

    it("fails on a hunk with more changed lines than its header states", () => {
        const failed = { applied: false, hunkIndex: 0 };
        const patch = `@@ -1,2 +1,2 @@\n${body}`;
        expect(apply(patch)).toEqual(failed);
        expect(
            applyUnifiedDiff({ text, patch: parseUnifiedDiff(patch)[0]! }),
        ).toEqual(failed);
    });

    it("applies a hunk that understates only its trailing context", () => {
        expect(apply("@@ -2,1 +2,1 @@\n-b\n+B\n c\n")).toEqual({
            applied: true,
            text: "a\nB\nc\nd\n",
        });
    });

    it("adds back the empty lines a hunk lost at its end", () => {
        const patch = "@@ -1,3 +1,3 @@\n-a\n+A\n x\n";
        const applied = { applied: true, text: "A\nx\n\n" };
        expect(applyUnifiedDiff({ text: "a\nx\n\n", patch })).toEqual(applied);
        expect(
            applyUnifiedDiff({
                text: "a\nx\n\n",
                patch: parseUnifiedDiff(patch)[0]!,
            }),
        ).toEqual(applied);
        expect(revertUnifiedDiff({ text: "A\nx\n\n", patch })).toEqual({
            applied: true,
            text: "a\nx\n\n",
        });
    });

    it("does not apply a hunk that lost a changed pair", () => {
        // The pair for `c` is gone, and `c` is not an empty line.
        const patch = "@@ -1,3 +1,3 @@\n-a\n+A\n b\n@@ -4 +4 @@\n-d\n+D\n";
        expect(apply(patch)).toEqual({ applied: false, hunkIndex: 0 });
    });

    it("builds no lines for a huge count", () => {
        const patch = "@@ -1,999999999 +1,999999999 @@\n-a\n+A\n";
        expect(apply(patch)).toEqual({ applied: false, hunkIndex: 0 });
    });

    it("reads a heading with a line separator or a carriage return", () => {
        const patch = "@@ -1 +1 @@ f\u2028g\rh\u2029\n-a\n+A\n";
        expect(apply(patch)).toEqual({ applied: true, text: "A\nb\nc\nd\n" });
        expect(parseUnifiedDiff(patch)[0]?.hunks[0]?.heading).toBe(
            "f\u2028g\rh\u2029",
        );
    });

    it.each([
        ["one short side", "@@ -1,4 +1,4 @@\n a\n-b\n", 0],
        ["no changed line", "@@ -1,4 +1,4 @@\n", 0],
        ["a line without a marker", "@@ -1,3 +1,3 @@\n a\n-b\n+B\nc\n", 0],
        ["changes after a blank line", "@@ -1 +1 @@\n-a\n+A\n\n-c\n+C\n", 0],
        ["changes after prose", "@@ -1 +1 @@\n-a\n+A\nnote\n+C\n", 0],
        ["an unreadable header", "--- a\n+++ b\n@@ @@\n-a\n+A\n", 0],
        ["a mangled header", "--- a\n+++ b\n@ -1 +1 @@\n-a\n+A\n", 0],
        ["a second unreadable header", "@@ -1 +1 @@\n-a\n+A\n@@ .. @@\n", 1],
        ["a binary change", "diff --git a/i b/i\nBinary files differ\n", 0],
    ])("fails on %s", (_name, patch, hunkIndex) => {
        expect(apply(patch)).toEqual({ applied: false, hunkIndex });
    });

    it("fails on a file object with a short hunk", () => {
        const file = parseUnifiedDiff("@@ -1,3 +1,3 @@\n-a\n+A\n")[0]!;
        expect(applyUnifiedDiff({ text, patch: file })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
    });

    it.each([
        ["old", { oldLines: 3 }],
        ["new", { newLines: 3 }],
    ])(
        "fails on a hunk object with fewer %s lines than it states",
        (_side, counts) => {
            const [hunk] = parseUnifiedDiff("@@ -1 +1 @@\n-a\n+A\n")[0]!.hunks;
            const file = {
                oldPath: "a",
                newPath: "a",
                hunks: [hunk!, { ...hunk!, ...counts }],
            };
            expect(applyUnifiedDiff({ text, patch: file })).toEqual({
                applied: false,
                hunkIndex: 1,
            });
        },
    );

    it("takes LF and CRLF patches on a CRLF text", () => {
        const crlf = "a\r\nb\r\n";
        const patch = "--- x\n+++ x\n@@ -1,2 +1,3 @@\n a\n-b\n+B\n+c\n";
        for (const form of [patch, patch.replaceAll("\n", "\r\n")]) {
            expect(applyUnifiedDiff({ text: crlf, patch: form })).toEqual({
                applied: true,
                text: "a\r\nB\r\nc\r\n",
            });
        }
        expect(
            applyUnifiedDiff({ text: crlf, patch: "@@ -1 +1 @@\n-z\n+y\n" }),
        ).toEqual({ applied: false, hunkIndex: 0 });
    });
});

describe("applyUnifiedDiff with a parsed file", () => {
    const text = "a\nb\nc\n";

    it.each([
        [
            "a second mangled header",
            "@@ -1 +1 @@\n-a\n+A\n@@ -3 +3 @\n-c\n+C\n",
            1,
        ],
        ["a first mangled header", "@@ -1 +1 @\n-a\n+A\n", 0],
        ["stray added lines", "@@ -1 +1 @@\n-a\n+A\nnote\n+C\n", 0],
    ])("never applies part of a file with %s", (_name, hunks, hunkIndex) => {
        const patch = `--- a\n+++ b\n${hunks}`;
        const [file] = parseUnifiedDiff(patch);
        const expected = { applied: false, hunkIndex };
        expect(applyUnifiedDiff({ text, patch })).toEqual(expected);
        expect(applyUnifiedDiff({ text, patch: file! })).toEqual(expected);
    });
});

describe("applyUnifiedDiff on a text that has moved", () => {
    const lines = Array.from({ length: 100 }, (_, index) => `line ${index}`);

    it("searches the whole text by default", () => {
        const patch = "@@ -90 +90 @@\n-line 89\n+changed\n";
        const text = `${lines.slice(60).join("\n")}\n`;
        expect(applyUnifiedDiff({ text, patch })).toEqual({
            applied: true,
            text: text.replace("line 89\n", "changed\n"),
        });
    });

    it.each([Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER])(
        "returns at once with maxOffset %d",
        (maxOffset) => {
            for (const start of ["1", "9".repeat(30)]) {
                const patch = `@@ -${start} +1 @@\n-a\n+b\n`;
                expect(
                    applyUnifiedDiff({ text: "zzz\n", patch, maxOffset }),
                ).toEqual({ applied: false, hunkIndex: 0 });
            }
        },
    );

    it.each([
        [2, true],
        [2.9, true],
        [1.9, false],
        [-1, false],
        [Number.NaN, false],
    ])(
        "searches two lines away with maxOffset %d: %j",
        (maxOffset, applied) => {
            const patch = "@@ -1 +1 @@\n-a\n+b\n";
            expect(
                applyUnifiedDiff({ text: "x\ny\na\n", patch, maxOffset })
                    .applied,
            ).toBe(applied);
        },
    );

    it("carries the offset of a hunk to the next one", () => {
        const block = "x\ny\nz\n";
        const first = `top\n${block}middle\n-\n-\n-\n-\n${block}`;
        const second = `TOP\n${block}middle\n-\n-\n-\n-\nx\nY\nz\n`;
        const added = "1\n2\n3\n4\n5\n6\n7\n8\n";
        const patch = formatUnifiedDiff({
            first,
            second,
            contextLines: 1,
        });
        expect(applyUnifiedDiff({ text: added + first, patch })).toEqual({
            applied: true,
            text: added + second,
        });
    });
});

describe("applyUnifiedDiff and the final line break", () => {
    const patch = "@@ -1,2 +1,2 @@\n-a\n+A\n b\n";

    it("stays as the text had it without a marker", () => {
        expect(applyUnifiedDiff({ text: "a\nb", patch })).toEqual({
            applied: true,
            text: "A\nb",
        });
        expect(applyUnifiedDiff({ text: "a\r\nb", patch })).toEqual({
            applied: true,
            text: "A\r\nb",
        });
        expect(
            applyUnifiedDiff({
                text: "a\nb",
                patch: "@@ -2 +2,2 @@\n b\n+c\n",
            }),
        ).toEqual({ applied: true, text: "a\nb\nc" });
    });

    it("ends a result made from an empty text", () => {
        expect(
            applyUnifiedDiff({ text: "", patch: "@@ -0,0 +1 @@\n+a\n" }),
        ).toEqual({ applied: true, text: "a\n" });
    });
});

describe("applyUnifiedDiff with a patch that creates a file", () => {
    it.each([
        ["hunks only", "@@ -0,0 +1 @@\n+new\n"],
        ["/dev/null", "--- /dev/null\n+++ b/x\n@@ -0,0 +1 @@\n+new\n"],
    ])("fails on a text that is not empty: %s", (_name, patch) => {
        expect(applyUnifiedDiff({ text: "old\n", patch })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
    });

    it("writes the text of a new git file", () => {
        const patch =
            "diff --git a/x b/x\nnew file mode 100644\n--- /dev/null\n+++ b/x\n@@ -0,0 +1 @@\n+new\n";
        expect(applyUnifiedDiff({ text: "", patch })).toEqual({
            applied: true,
            text: "new\n",
        });
        expect(revertUnifiedDiff({ text: "new\n", patch })).toEqual({
            applied: true,
            text: "",
        });
    });

    it("still adds a first line to a named file without context", () => {
        const patch = formatUnifiedDiff({
            first: "a\n",
            second: "x\na\n",
            contextLines: 0,
        });
        expect(applyUnifiedDiff({ text: "a\n", patch })).toEqual({
            applied: true,
            text: "x\na\n",
        });
    });
});

describe("applyUnifiedDiff with a patch written by hand", () => {
    it("reads a blank context line without its space", () => {
        expect(
            applyUnifiedDiff({
                text: "a\n\nb\n",
                patch: "@@ -1,3 +1,3 @@\n a\n\n-b\n+B\n",
            }),
        ).toEqual({ applied: true, text: "a\n\nB\n" });
    });

    it("fails on a short hunk whose lost lines are not empty in the text", () => {
        expect(
            applyUnifiedDiff({
                text: "a\nx\nb\n",
                patch: "@@ -1,3 +1,3 @@\n-a\n+A\n x\n",
            }),
        ).toEqual({ applied: false, hunkIndex: 0 });
    });

    it("applies a git format-patch mail with dashes in its message", () => {
        const mail = [
            "Subject: [PATCH] change",
            "",
            "--- notes",
            "- a point",
            "---",
            " x | 2 +-",
            "",
            "diff --git a/x b/x",
            "--- a/x",
            "+++ b/x",
            "@@ -1 +1 @@",
            "-a",
            "+b",
            "-- ",
            "2.43.0",
            "",
            "",
        ].join("\n");
        expect(applyUnifiedDiff({ text: "a\n", patch: mail })).toEqual({
            applied: true,
            text: "b\n",
        });
        const series = parseUnifiedDiff(mail + mail);
        expect(series.map((file) => file.oldPath)).toEqual(["x", "x"]);
        expect(series.map((file) => file.brokenHunkIndex)).toEqual([
            undefined,
            undefined,
        ]);
    });
});

describe("applyUnifiedDiff with text it cannot use", () => {
    it.each([
        [
            "a context diff",
            "*** first\n--- second\n***************\n*** 1,2 ****\n  a\n! b\n--- 1,2 ----\n  a\n! c\n",
        ],
        ["a note that starts with dashes", "--- notes\nhello\n"],
        ["one header line", "--- a/x\n"],
        ["headers only", "--- a/x\n+++ b/x\n"],
        ["a broken hunk header", "--- a/x\n+++ b/x\n@ -1 +1 @@\n a\n"],
        ["a git header only", "diff --git a/x b/x\nindex 1..2 100644\n"],
    ])("fails on %s", (_name, patch) => {
        const failed = { applied: false, hunkIndex: 0 };
        expect(applyUnifiedDiff({ text: "a\nb\n", patch })).toEqual(failed);
        expect(revertUnifiedDiff({ text: "a\nb\n", patch })).toEqual(failed);
    });

    it.each([
        ["new", "new file mode 100644\n"],
        ["deleted", "deleted file mode 100644\n"],
    ])("fails on an empty %s file and a text with content", (_name, lines) => {
        const patch = `diff --git a/x b/x\n${lines}`;
        const failed = { applied: false, hunkIndex: 0 };
        expect(applyUnifiedDiff({ text: "a\n", patch })).toEqual(failed);
        expect(revertUnifiedDiff({ text: "a\n", patch })).toEqual(failed);
    });

    it("fails on a deletion that would leave text", () => {
        const patch = "--- a/x\n+++ /dev/null\n@@ -1 +0,0 @@\n-a\n";
        const failed = { applied: false, hunkIndex: 0 };
        expect(applyUnifiedDiff({ text: "a\nb\n", patch })).toEqual(failed);
        const creation = "--- /dev/null\n+++ b/x\n@@ -0,0 +1 @@\n+a\n";
        expect(revertUnifiedDiff({ text: "a\nb\n", patch: creation })).toEqual(
            failed,
        );
        expect(applyUnifiedDiff({ text: "a\n", patch })).toEqual({
            applied: true,
            text: "",
        });
    });

    it.each([
        ["a mode change", "old mode 100644\nnew mode 100755\n"],
        ["a rename", "rename from x\nrename to x\n"],
        ["a copy", "copy from x\ncopy to x\n"],
        ["an empty new file", "new file mode 100644\n"],
        ["an empty deleted file", "deleted file mode 100644\n"],
    ])("accepts %s with no hunk", (_name, lines) => {
        const patch = `diff --git a/x b/x\n${lines}`;
        expect(applyUnifiedDiff({ text: "", patch })).toEqual({
            applied: true,
            text: "",
        });
    });

    it("fails on a diff of several files with binary ones", () => {
        const patch =
            "Binary files old/0.bin and new/0.bin differ\n--- old/a\n+++ new/a\n@@ -1 +1 @@\n-a\n+b\n";
        expect(applyUnifiedDiff({ text: "a\n", patch })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
    });
});

describe("applyUnifiedDiff with lines it only adds", () => {
    it("fails past the end of the text", () => {
        const patch = "@@ -50,0 +51 @@\n+z\n";
        expect(applyUnifiedDiff({ text: "a\n", patch })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
    });

    it("adds at the end when the hunk before moved as far", () => {
        const patch = "@@ -4 +4 @@\n-d\n+D\n@@ -6,0 +7 @@\n+z\n";
        expect(applyUnifiedDiff({ text: "c\nd\ne\nf\n", patch })).toEqual({
            applied: true,
            text: "c\nD\ne\nf\nz\n",
        });
    });

    it("writes LF when a patch has no line break to compare", () => {
        const patch = formatUnifiedDiff({
            first: "a\nb",
            second: "a\nb\nc",
            contextLines: 0,
        });
        expect(applyUnifiedDiff({ text: "a\r\nb", patch })).toEqual({
            applied: true,
            text: "a\r\nb\nc",
        });
    });

    it("applies many hunks to a long text in time", () => {
        const first = "a\nb\n".repeat(100_000);
        const patch = Array.from(
            { length: 10_000 },
            (_value, index) =>
                `@@ -${String(index * 20 + 1)} +${String(index * 20 + 1)} @@\n-a\n+c\n`,
        ).join("");
        const started = performance.now();
        expect(applyUnifiedDiff({ text: first, patch }).applied).toBe(true);
        expect(performance.now() - started).toBeLessThan(2000);
    });
});

describe("applyUnifiedDiff search on repeated lines", () => {
    it("fails a long hunk that does not fit in linear time", () => {
        const text = "a\n".repeat(100_000);
        const patch = `@@ -1,50001 +1,50000 @@\n${" a\n".repeat(50_000)}-b\n`;
        const started = performance.now();
        expect(applyUnifiedDiff({ text, patch })).toEqual({
            applied: false,
            hunkIndex: 0,
        });
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it.each([
        ["the earlier of two as near", 3, "1\nX\n3\nb\n5\n"],
        ["the nearer one when it comes later", 5, "1\nb\n3\nX\n5\n"],
        ["the nearer of two", 4, "1\nb\n3\nX\n5\n"],
    ])("takes %s", (_name, line, expected) => {
        const text = "1\nb\n3\nb\n5\n";
        const patch = `@@ -${line} +${line} @@\n-b\n+X\n`;
        expect(applyUnifiedDiff({ text, patch })).toEqual({
            applied: true,
            text: expected,
        });
    });

    it("finds a hunk far from its stated line, within maxOffset", () => {
        const text = `${"x\n".repeat(1000)}b\n`;
        const patch = "@@ -1 +1 @@\n-b\n+c\n";
        expect(applyUnifiedDiff({ text, patch })).toMatchObject({
            applied: true,
        });
        expect(applyUnifiedDiff({ text, patch, maxOffset: 999 })).toMatchObject(
            { applied: false },
        );
    });
});
