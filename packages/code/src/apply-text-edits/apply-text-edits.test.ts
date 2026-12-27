import { describe, expect, it } from "vitest";
import { applyTextEdits } from "./apply-text-edits.js";
import type { TextEditType } from "./apply-text-edits.type.js";

/** Applies one edit to `text`. */
function edit(text: string, oldText: string, newText: string, all?: boolean) {
    const edits: TextEditType[] = [
        { oldText, newText, ...(all === undefined ? {} : { replaceAll: all }) },
    ];

    return applyTextEdits({ text, edits });
}

/** The result of edits that all apply. */
function done(text: string) {
    return { applied: true, text };
}

/** The result of a first edit that is not found. */
const missing = { applied: false, editIndex: 0, reason: "not-found" };

/** The result of a first edit that matches `matchCount` places. */
function ambiguous(matchCount: number) {
    return { applied: false, editIndex: 0, reason: "ambiguous", matchCount };
}

describe("applyTextEdits", () => {
    it("replaces a passage inside a line and across lines", () => {
        expect(edit("const a = 1;\n", "a = 1", "a = 2")).toEqual(
            done("const a = 2;\n"),
        );
        expect(edit("a\nb\nc\n", "a\nb", "A")).toEqual(done("A\nc\n"));
        expect(edit("Hello wörld 👋", "wörld 👋", "world")).toEqual(
            done("Hello world"),
        );
        expect(edit("a\nb\n", "b\n", "")).toEqual(done("a\n"));
    });

    it("writes newText literally", () => {
        expect(edit("a b", "b", "$& $1 $$")).toEqual(done("a $& $1 $$"));
        expect(edit("b b", "b", "$&", true)).toEqual(done("$& $&"));
    });

    it("applies edits in order, each on the result before it", () => {
        expect(
            applyTextEdits({
                text: "one",
                edits: [
                    { oldText: "one", newText: "two" },
                    { oldText: "two", newText: "three" },
                ],
            }),
        ).toEqual(done("three"));
    });

    it("applies nothing when an edit fails, and says which", () => {
        const edits = Object.freeze([
            Object.freeze({ oldText: "a", newText: "b" }),
            Object.freeze({ oldText: "zzz", newText: "c" }),
        ]);
        expect(applyTextEdits({ text: "a", edits })).toEqual({
            applied: false,
            editIndex: 1,
            reason: "not-found",
        });
    });

    it("returns the text for no edits", () => {
        expect(applyTextEdits({ text: "a", edits: [] })).toEqual(done("a"));
    });

    it("fails on several matches without replaceAll", () => {
        expect(edit("x, x, x", "x", "y")).toEqual(ambiguous(3));
        expect(edit("x, x", "x", "y", false)).toEqual(ambiguous(2));
        expect(edit("aaa", "aa", "b")).toEqual(ambiguous(2));
    });

    it("replaces all matches from left to right without overlap", () => {
        expect(edit("x, x, x", "x", "y", true)).toEqual(done("y, y, y"));
        expect(edit("aaa", "aa", "b", true)).toEqual(done("ba"));
        expect(edit("aaaa", "aa", "b", true)).toEqual(done("bb"));
        expect(edit("abababa", "aba", "-", true)).toEqual(done("-b-"));
        expect(edit("a", "z", "y", true)).toEqual(missing);
    });

    it("creates the content of an empty text with an empty oldText", () => {
        expect(edit("", "", "new\n")).toEqual(done("new\n"));
        expect(edit("a", "", "new")).toEqual({
            applied: false,
            editIndex: 0,
            reason: "empty",
        });
        expect(edit("", "a", "b")).toEqual(missing);
    });

    it("does not fold case or normalize characters", () => {
        expect(edit("Hello", "hello", "Hi")).toEqual(missing);
        expect(edit("caf\u00E9", "cafe\u0301", "tea")).toEqual(missing);
    });
});

describe("applyTextEdits on a CRLF text", () => {
    it("matches an LF oldText and keeps CRLF", () => {
        expect(edit("a\r\nb\r\nc\r\n", "a\nb", "A\nB\nB2")).toEqual(
            done("A\r\nB\r\nB2\r\nc\r\n"),
        );
        expect(edit("a\r\nb\r\n", "b", "b\nc")).toEqual(
            done("a\r\nb\r\nc\r\n"),
        );
        expect(edit("a\r\nbc\r\n", "a\nb", "x\ny")).toEqual(
            done("x\r\nyc\r\n"),
        );
        expect(edit("a\r\nb\r\n", "a\r\nb", "x\r\ny")).toEqual(
            done("x\r\ny\r\n"),
        );
    });

    it("keeps CRLF after an edit has removed every line break", () => {
        expect(
            applyTextEdits({
                text: "a\r\nb",
                edits: [
                    { oldText: "a\nb", newText: "ab" },
                    { oldText: "ab", newText: "a\nb" },
                ],
            }),
        ).toEqual(done("a\r\nb"));
    });

    it("does not let an edit change the line ends", () => {
        expect(edit("a\r\nb\r\n", "\r\n", "\n", true)).toEqual(
            done("a\r\nb\r\n"),
        );
    });
});

describe("applyTextEdits line breaks of newText", () => {
    it.each([
        ["an LF text and a CRLF edit", "a\nb\n", "a\r\nb", "x\r\ny", "x\ny\n"],
        [
            "CRLF lines of a mixed text",
            "h\nk\r\na\r\nb\r\nc\r\n",
            "a\nb",
            "x\ny",
            "h\nk\r\nx\r\ny\r\nc\r\n",
        ],
        [
            "a line of a mixed text",
            "a\r\nb\nc\n",
            "b",
            "x\ny",
            "a\r\nx\ny\nc\n",
        ],
        [
            "line by line",
            "a\r\nb\nc\n",
            "a\r\nb\n",
            "1\n2\n3\n",
            "1\r\n2\n3\nc\n",
        ],
        [
            "a last line without a break",
            "a\r\nb\nc",
            "c",
            "x\ny",
            "a\r\nb\nx\r\ny",
        ],
        ["a text without a break", "a", "a", "x\r\ny", "x\r\ny"],
        ["a match inside a CRLF", "a\r\nb\nc", "\nb", "\nz", "a\r\nz\nc"],
        ["whole lines with spaces", "a \r\nb \r\n", "a\r\nb\n", "c\n", "c\r\n"],
    ])("follows %s", (_name, text, oldText, newText, expected) => {
        expect(edit(text, oldText, newText)).toEqual(done(expected));
    });

    it("follows the line of each match of replaceAll", () => {
        expect(edit("x\r\nx\nx", "x", "y\nz", true)).toEqual(
            done("y\r\nz\r\ny\nz\ny\r\nz"),
        );
    });
});

describe("applyTextEdits without the white space at line ends", () => {
    it("matches whole lines and writes newText as it is", () => {
        expect(
            edit("if (a) {  \n  b();\t\n}\n", "if (a) {\n  b();", "c();"),
        ).toEqual(done("c();\n}\n"));
        expect(edit("x\na\nb\ny\n", "a  \nb \n", "c\n")).toEqual(
            done("x\nc\ny\n"),
        );
        expect(edit("a \r\nb \r\nc\r\n", "a\nb", "d\ne")).toEqual(
            done("d\r\ne\r\nc\r\n"),
        );
    });

    it("counts indentation and needs whole lines", () => {
        expect(edit("    a = 1;  \n", "  a = 1;\t", "b")).toEqual(missing);
        expect(edit("x = foo();\n", "foo(); ", "b")).toEqual(missing);
    });

    it("prefers the exact match", () => {
        expect(edit("a \nb\na\t\n", "a ", "c")).toEqual(done("c\nb\na\t\n"));
    });

    it("fails on several places, also with replaceAll", () => {
        const text = "a  \nb\na\t\n";
        expect(edit(text, "a\t ", "c")).toEqual(ambiguous(2));
        expect(edit(text, "a\t ", "c", true)).toEqual(ambiguous(2));
    });

    it("gives no match for white space alone", () => {
        expect(edit("a\n\nb\n", "  ", "c")).toEqual(missing);
        expect(edit("a\n\nb\n", " \n", "c")).toEqual(missing);
    });

    it("needs a line break where oldText ends with one", () => {
        expect(edit("x\nb \t", "b\n", "c")).toEqual(missing);
        expect(edit("x\nb \t", "b\t", "c")).toEqual(done("x\nc"));
    });

    it("skips a byte order mark and keeps it", () => {
        expect(edit("\uFEFFa \nb\n", "a\nb", "c")).toEqual(done("\uFEFFc\n"));
        expect(edit("\uFEFFa \nb\n", "\uFEFFa\nb", "\uFEFFc")).toEqual(
            done("\uFEFFc\n"),
        );
    });
});

describe("applyTextEdits on long repetitive input", () => {
    it.each([
        ["characters", "a".repeat(200_000), `${"a".repeat(100_000)}b`],
        ["lines", "a\n".repeat(100_000), `${"a \n".repeat(50_000)}b`],
    ])("searches %s in linear time", (_name, text, oldText) => {
        const started = performance.now();
        expect(edit(text, oldText, "c")).toEqual(missing);
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("replaces many matches on one long line in linear time", () => {
        const text = `${"a".repeat(200_000)}\r\n`;
        const started = performance.now();
        expect(edit(text, "a", "b\n", true)).toEqual(
            done(`${"b\r\n".repeat(200_000)}\r\n`),
        );
        expect(performance.now() - started).toBeLessThan(2000);
    });
});
