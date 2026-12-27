import { describe, expect, it } from "vitest";
import { getDiffRows } from "./get-diff-rows.js";
import type { DiffRowType } from "./get-diff-rows.type.js";

describe("getDiffRows", () => {
    it("marks the changed words of a replaced line", () => {
        expect(
            getDiffRows({ first: "a = 1\n", second: "a = 2\n" }),
        ).toStrictEqual([
            {
                type: "change",
                first: {
                    lineNumber: 1,
                    parts: [
                        { type: "equal", text: "a = " },
                        { type: "delete", text: "1" },
                    ],
                },
                second: {
                    lineNumber: 1,
                    parts: [
                        { type: "equal", text: "a = " },
                        { type: "insert", text: "2" },
                    ],
                },
            },
        ]);
    });

    it("gives equal rows for equal texts and nothing for empty ones", () => {
        expect(getDiffRows({ first: "a\n\n", second: "a\n\n" })).toStrictEqual([
            {
                type: "equal",
                first: { lineNumber: 1, parts: [{ type: "equal", text: "a" }] },
                second: {
                    lineNumber: 1,
                    parts: [{ type: "equal", text: "a" }],
                },
            },
            {
                type: "equal",
                first: { lineNumber: 2, parts: [] },
                second: { lineNumber: 2, parts: [] },
            },
        ]);
        expect(getDiffRows({ first: "", second: "" })).toEqual([]);
    });

    it("does not compare line breaks", () => {
        const rows = getDiffRows({ first: "a\r\nb\r\n", second: "a\nb" });
        expect(rows.map((row) => row.type)).toEqual(["equal", "equal"]);
    });

    it("pairs the similar lines of an uneven block", () => {
        expect(
            describeRows(
                getDiffRows({
                    first: "const total = 1;\nreturn total;\n",
                    second: "// the sum\nconst total = 2;\n\nreturn total + 1;\n",
                }),
            ),
        ).toEqual(["insert - 1", "change 1 2", "insert - 3", "change 2 4"]);
    });

    it("pairs unlike lines by position and leaves the rest", () => {
        expect(
            describeRows(getDiffRows({ first: "a\nb\nc\n", second: "x\n" })),
        ).toEqual(["change 1 1", "delete 2 -", "delete 3 -"]);
        expect(
            describeRows(
                getDiffRows({ first: "x = 1\n", second: "y\nz\nx = 2\nw\n" }),
            ),
        ).toEqual(["insert - 1", "insert - 2", "change 1 3", "insert - 4"]);
    });

    it("pairs a very large block by position", () => {
        const first = Array.from({ length: 200 }, (_, i) => `a ${i}`);
        const second = ["new", ...first.map((line) => `${line} b`)];
        const rows = getDiffRows({
            first: first.join("\n"),
            second: second.join("\n"),
        });
        expect(describeRows(rows.slice(0, 1))).toEqual(["change 1 1"]);
        expect(rows).toHaveLength(201);
    });

    it("keeps only the context around changes", () => {
        const first = "1\n2\n3\n4\n5\n6\n7\n8\n9\n";
        const second = "1\n2\nx\n4\n5\n6\n7\ny\n9\n";
        expect(
            describeRows(getDiffRows({ first, second, contextLines: 1 })),
        ).toEqual([
            "equal 2 2",
            "change 3 3",
            "equal 4 4",
            "equal 7 7",
            "change 8 8",
            "equal 9 9",
        ]);
        expect(getDiffRows({ first, second, contextLines: -1 })).toHaveLength(
            2,
        );
        expect(
            getDiffRows({ first, second, contextLines: Infinity }),
        ).toHaveLength(9);
        expect(getDiffRows({ first, second: first, contextLines: 3 })).toEqual(
            [],
        );
    });

    it("gives both texts back from the parts", () => {
        const first = "# Title\n\nOld intro.\nKept.\n- one\n";
        const second = "# Title\n\nA better intro.\nKept.\n- one\n- two\n";
        const rows = getDiffRows({ first, second });
        for (const [side, text] of [
            ["first", first],
            ["second", second],
        ] as const) {
            const lines = rows.flatMap((row) => {
                const value = row[side];
                return value === undefined
                    ? []
                    : [value.parts.map((part) => part.text).join("")];
            });
            expect(`${lines.join("\n")}\n`).toBe(text);
        }
    });

    it("keeps each side's own text for lines that differ in whitespace", () => {
        const first = "if (a) {\nrun();\n}\nx = 1;\n";
        const second = "if (a)  {\n\trun();\n}\u00a0\nx=2;\n";
        const rows = getDiffRows({ first, second, ignoreWhitespace: true });
        expect(describeRows(rows)).toEqual([
            "equal 1 1",
            "equal 2 2",
            "equal 3 3",
            "change 4 4",
        ]);
        expect(rows[1]).toStrictEqual({
            type: "equal",
            first: {
                lineNumber: 2,
                parts: [{ type: "equal", text: "run();" }],
            },
            second: {
                lineNumber: 2,
                parts: [{ type: "equal", text: "\trun();" }],
            },
        });
        expect(describeRows(getDiffRows({ first, second }))[1]).toBe(
            "change 2 2",
        );
    });

    it("keeps an added blank line and ignores whitespace in a blank one", () => {
        expect(
            describeRows(
                getDiffRows({
                    first: "a\n\nb\n",
                    second: "a\n  \n\nb\n",
                    ignoreWhitespace: true,
                }),
            ),
        ).toEqual(["equal 1 1", "equal 2 2", "insert - 3", "equal 3 4"]);
        expect(
            getDiffRows({
                first: "a b\n",
                second: "ab\n",
                ignoreWhitespace: true,
                contextLines: 3,
            }),
        ).toEqual([]);
    });

    it("pairs an added blank line that takes the place of a removed one", () => {
        expect(
            describeRows(
                getDiffRows({
                    first: "a\nfoo\nb\n",
                    second: "a\n\nbar\nb\n",
                    ignoreWhitespace: true,
                }),
            ),
        ).toEqual(["equal 1 1", "change 2 2", "insert - 3", "equal 3 4"]);
    });

    it("handles 20,000 changed lines in time", () => {
        const first = "a\n".repeat(20_000);
        const second = "b\n".repeat(20_000);
        const started = performance.now();
        expect(getDiffRows({ first, second })).toHaveLength(20_000);
        expect(performance.now() - started).toBeLessThan(5000);
    });
});

/** Each row as its type and the two line numbers. */
function describeRows(rows: readonly DiffRowType[]): string[] {
    return rows.map(
        (row) =>
            `${row.type} ${row.first?.lineNumber ?? "-"} ${row.second?.lineNumber ?? "-"}`,
    );
}

describe("getDiffRows segmenter", () => {
    it("makes one word segmenter for all the rows of a call", () => {
        const Segmenter = Intl.Segmenter;
        let made = 0;
        class CountingSegmenter extends Segmenter {
            constructor(...options: ConstructorParameters<typeof Segmenter>) {
                super(...options);
                made += 1;
            }
        }
        Reflect.set(Intl, "Segmenter", CountingSegmenter);
        try {
            getDiffRows({ first: "a 1\nx\nb 1\n", second: "a 2\nx\nb 2\n" });
        } finally {
            Reflect.set(Intl, "Segmenter", Segmenter);
        }

        expect(made).toBe(1);
    });
});
