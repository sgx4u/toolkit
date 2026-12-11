import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunkMarkdown, estimateTokenCount } from "../index.js";
import { parseMarkdownBlocks } from "../utils/parse-markdown-blocks.util.js";

function countWords(text: string): number {
    const trimmed = text.trim();
    if (trimmed.length === 0) return 0;
    return trimmed.split(/\s+/).length;
}

function countCodePoints(text: string): number {
    return [...text].length;
}

function measureCountTokens(countTokens: (text: string) => number) {
    let charactersCounted = 0;
    return {
        countTokens: (text: string): number => {
            charactersCounted += text.length;
            return countTokens(text);
        },
        charactersCounted: () => charactersCounted,
    };
}

function repeatedParagraphs(paragraphCount: number): string {
    return Array.from(
        { length: paragraphCount },
        (_, index) => `Paragraph number ${index} has a short sentence.\n\n`,
    ).join("");
}

const document = `# Guide

Intro text stays here.

## Install

Run the command.

- first item
- second item

> A quoted line.

\`\`\`js
const value = 1;
const other = 2;
\`\`\`

| name | cost |
| ---- | ---- |
| tea | 2 |
| rice | 4 |

---

Setext title
============

Closing words.
`;

describe("chunkMarkdown", () => {
    it("keeps Markdown chunks ordered, within the ceiling, and non-overlapping", () => {
        fc.assert(
            fc.property(
                fc.string({ maxLength: 40 }),
                fc.integer({ min: 8, max: 24 }),
                (text, maxTokens) => {
                    const options = {
                        text,
                        maxTokens,
                        overlapTokens: 0 as const,
                        locale: "en",
                    };
                    let chunks: ReturnType<typeof chunkMarkdown>;
                    try {
                        chunks = chunkMarkdown(options);
                    } catch (error) {
                        expect(error).toBeInstanceOf(RangeError);
                        return;
                    }
                    expect(chunkMarkdown(options)).toEqual(chunks);
                    const covered = new Set<number>();
                    chunks.forEach((chunk, index) => {
                        expect(chunk.index).toBe(index);
                        expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
                        expect(chunk.tokenCount).toBe(
                            estimateTokenCount(chunk.text),
                        );
                        for (
                            let offset = chunk.start;
                            offset < chunk.end;
                            offset += 1
                        ) {
                            expect(covered.has(offset)).toBe(false);
                            covered.add(offset);
                        }
                    });
                    if (text.trim().length === 0) {
                        expect(chunks).toEqual([]);
                        return;
                    }
                    for (let offset = 0; offset < text.length; offset += 1) {
                        if (text[offset]?.trim()) {
                            expect(covered.has(offset)).toBe(true);
                        }
                    }
                },
            ),
            { seed: 20_261_130, numRuns: 25 },
        );
    });

    it("returns an empty list for empty or whitespace-only markdown", () => {
        expect(chunkMarkdown({ text: "" })).toEqual([]);
        expect(chunkMarkdown({ text: "\n\n" })).toEqual([]);
    });

    it("keeps a short document in one chunk and records the heading path", () => {
        const text = "# Guide\n\nHello there.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 50,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.text).toBe(text);
        expect(chunks[0]?.headingPath).toEqual(["Guide"]);
        expect(chunks[0]?.start).toBe(0);
        expect(chunks[0]?.end).toBe(text.length);
    });

    it("records ATX and setext headings without their markers", () => {
        const chunks = chunkMarkdown({
            text: document,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const paths = chunks.map((chunk) => chunk.headingPath.join(" / "));
        expect(paths.some((path) => path === "Guide")).toBe(true);
        expect(paths.some((path) => path.includes("Install"))).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 8)).toBe(true);
        expect(chunks.map((chunk) => chunk.index)).toEqual(
            chunks.map((_, index) => index),
        );
    });

    it("does not split a fence, table, or list item that fits", () => {
        const text = [
            "# Notes",
            "",
            "- one item that stays together",
            "",
            "```js",
            "const value = 1;",
            "```",
            "",
            "| h |",
            "| --- |",
            "| a |",
            "",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 30,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const blocks = [
            "- one item that stays together\n",
            "```js\nconst value = 1;\n```\n",
            "| h |\n| --- |\n| a |\n",
        ];
        for (const block of blocks) {
            expect(chunks.some((chunk) => chunk.text.includes(block))).toBe(
                true,
            );
        }
        expect(chunks.every((chunk) => chunk.tokenCount <= 30)).toBe(true);
    });

    it.each([
        {
            scenario: "a fence after a paragraph",
            text: "Hello world.\n\n```js\nconst value = 1;\nconst other = 2;\n```\n",
            maxTokens: 14,
            blocks: ["```js\nconst value = 1;\nconst other = 2;\n```\n"],
        },
        {
            scenario: "two list items",
            text: "- alpha beta gamma delta\n- epsilon zeta eta theta\n",
            maxTokens: 10,
            blocks: [
                "- alpha beta gamma delta\n",
                "- epsilon zeta eta theta\n",
            ],
        },
        {
            scenario: "two tables",
            text: "| a | b |\n| --- | --- |\n| 1 | 2 |\n\n| c |\n| --- |\n| 3 |\n",
            maxTokens: 10,
            blocks: [
                "| a | b |\n| --- | --- |\n| 1 | 2 |\n",
                "| c |\n| --- |\n| 3 |\n",
            ],
        },
    ])(
        "moves $scenario to the next chunk when it fits maxTokens but not the space left",
        ({ text, maxTokens, blocks }) => {
            const chunks = chunkMarkdown({ text, maxTokens, overlapTokens: 0 });
            expect(chunks.length).toBeGreaterThan(1);
            for (const block of blocks) {
                expect(estimateTokenCount(block)).toBeLessThanOrEqual(
                    maxTokens,
                );
                expect(chunks.some((chunk) => chunk.text.includes(block))).toBe(
                    true,
                );
            }
            expect(chunks.every((chunk) => chunk.tokenCount <= maxTokens)).toBe(
                true,
            );
            expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        },
    );

    it("does not overlap when no whole sentence fits overlapTokens", () => {
        const text = "One two three four five. Six seven eight nine ten.";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 8,
            overlapTokens: 2,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "One two three four five. Six seven eight ",
            "nine ten.",
        ]);
        expect(chunks[1]?.start).toBe(chunks[0]?.end);
    });

    it("forces a reopened fence piece above the overlap budget into its own chunk", () => {
        const text = ["```", "a b c", "d e f", "g h i", "```"].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 6,
            overlapTokens: 2,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "```\na b c\n```\n",
            "```\nd e f\n```\n",
            "```\ng h i\n```",
        ]);
        expect(chunks.every((chunk) => chunk.tokenCount <= 6)).toBe(true);
    });

    it.each([
        {
            scenario: "an = underline as level one",
            text: "This is a paragraph\nthat wraps.\n=======\n\nBody.\n\n## Child\n\nMore.",
            paths: [
                ["This is a paragraph that wraps."],
                ["This is a paragraph that wraps.", "Child"],
            ],
        },
        {
            scenario: "a - underline as level two",
            text: "# Top\n\nhello\nworld\n---\n\nAfter",
            paths: [["Top"], ["Top", "hello world"]],
        },
    ])(
        "reads a wrapped paragraph above $scenario setext heading",
        ({ text, paths }) => {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });
            const seen = chunks.map((chunk) => chunk.headingPath);
            for (const path of paths) expect(seen).toContainEqual(path);
        },
    );

    it.each([
        { scenario: "a closing # run", line: "# Title #", path: ["Title"] },
        {
            scenario: "a closing run and trailing spaces",
            line: "## Title ##   ",
            path: ["Title"],
        },
        {
            scenario: "a # glued to the title",
            line: "# Title#",
            path: ["Title#"],
        },
        { scenario: "only a closing run", line: "### ###", path: [""] },
        {
            scenario: "a tab after the marks",
            line: "#\tTabbed",
            path: ["Tabbed"],
        },
        {
            scenario: "three leading spaces",
            line: "   # Indented",
            path: ["Indented"],
        },
        { scenario: "six marks", line: "###### Six", path: ["Six"] },
    ])("reads an ATX heading with $scenario", ({ line, path }) => {
        const chunks = chunkMarkdown({
            text: `${line}\n\nBody.`,
            maxTokens: 100,
            overlapTokens: 0,
        });
        expect(chunks[0]?.headingPath).toEqual(path);
    });

    it.each([
        { scenario: "seven marks", line: "####### Seven" },
        { scenario: "no space after the marks", line: "#5 bolt" },
        { scenario: "four leading spaces", line: "    # Code" },
    ])("does not read $scenario as an ATX heading", ({ line }) => {
        const chunks = chunkMarkdown({
            text: `${line}\n\nBody.`,
            maxTokens: 100,
            overlapTokens: 0,
        });
        expect(chunks[0]?.headingPath).toEqual([]);
    });

    it("parses ATX headings with long tab runs in linear time", () => {
        const tabs = "\t".repeat(100_000);
        const startedAt = performance.now();
        const opening = chunkMarkdown({
            text: `#${tabs}x\n\nBody.`,
            maxTokens: 1_000_000,
            overlapTokens: 0,
        });
        const inner = chunkMarkdown({
            text: `# a${tabs}b\n\nBody.`,
            maxTokens: 1_000_000,
            overlapTokens: 0,
        });
        const elapsed = performance.now() - startedAt;
        expect(opening[0]?.headingPath).toEqual(["x"]);
        expect(inner[0]?.headingPath).toEqual([`a${tabs}b`]);
        expect(elapsed).toBeLessThan(1000);
    });

    it("keeps --- after a blank line as a thematic break, not a heading", () => {
        const chunks = chunkMarkdown({
            text: "hello\nworld\n\n---\n\nAfter",
            maxTokens: 100,
            overlapTokens: 0,
        });
        expect(chunks[0]?.headingPath).toEqual([]);
    });

    it("reopens a fence that exceeds maxTokens and points at the original lines", () => {
        const text = ["```js", "alpha", "beta", "gamma", "delta", "```"].join(
            "\n",
        );
        const chunks = chunkMarkdown({
            text,
            maxTokens: 24,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "```js\nalpha\nbeta\n```\n",
            "```js\ngamma\ndelta\n```",
        ]);
        const firstChunk = chunks[0];
        expect(firstChunk?.start).toBe(0);
        expect(firstChunk?.text).not.toBe(
            text.slice(firstChunk?.start ?? 0, firstChunk?.end ?? 0),
        );
        expect(chunks[1]?.text).not.toBe(
            text.slice(chunks[1]?.start ?? 0, chunks[1]?.end ?? 0),
        );
        expect(chunks.every((chunk) => chunk.tokenCount <= 24)).toBe(true);
    });

    it("repeats a table header when the table exceeds maxTokens", () => {
        const text = ["| h |", "| --- |", "| a |", "| b |", "| c |"].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 22,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "| h |\n| --- |\n| a |\n",
            "| h |\n| --- |\n| b |\n",
            "| h |\n| --- |\n| c |",
        ]);
        expect(chunks[1]?.text).not.toBe(
            text.slice(chunks[1]?.start ?? 0, chunks[1]?.end ?? 0),
        );
    });

    it("keeps a heading with the following sentence when they fit together", () => {
        const text = "# Title\n\nAlpha beta gamma delta epsilon zeta.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks[0]?.text.startsWith("# Title")).toBe(true);
        expect(chunks[0]?.headingPath).toEqual(["Title"]);
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
        expect(chunks.some((chunk) => chunk.text === "# Title\n")).toBe(false);
    });

    it("covers every non-whitespace character when overlap is zero", () => {
        const chunks = chunkMarkdown({
            text: document,
            maxTokens: 6,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const covered = new Set<number>();
        for (const chunk of chunks) {
            for (let index = chunk.start; index < chunk.end; index += 1) {
                expect(covered.has(index)).toBe(false);
                covered.add(index);
            }
        }
        for (let index = 0; index < document.length; index += 1) {
            if (document[index]?.trim()) expect(covered.has(index)).toBe(true);
        }
    });

    it("records a setext heading without the underline", () => {
        const text = "Setext title\n============\n\nClosing words.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.headingPath).toEqual(["Setext title"]);
    });

    it("parses a blockquote, a thematic break, and a pipe-less table", () => {
        const text = [
            "> quoted words here",
            "",
            "---",
            "",
            "left | right",
            "--- | ---",
            "one | two",
            "",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.text).toBe(text);
    });

    it("keeps an unclosed fence together when it fits", () => {
        const text = "```js\nconst value = 1;\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks[0]?.text).toBe(text);
    });

    it("does not cut a fence nested in a list item that has to be split", () => {
        const text = [
            "- intro words that make this item long",
            "",
            "  ```js",
            "  const value = 1;",
            "  ```",
            "",
            "  tail words after the fence keep going",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const fenceChunks = chunks.filter((chunk) =>
            chunk.text.includes("```"),
        );
        expect(fenceChunks.length).toBeGreaterThan(0);
        expect(
            fenceChunks.some(
                (chunk) =>
                    chunk.text.includes("```js") &&
                    chunk.text.includes("const value = 1;"),
            ),
        ).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 8)).toBe(true);
    });

    it("ends a paragraph when the next line starts another block", () => {
        const text = [
            "paragraph line",
            "still the paragraph",
            "```js",
            "const value = 1;",
            "```",
            "before heading",
            "# Heading",
            "before break",
            "---",
            "before quote",
            "> quoted",
            "before list",
            "- item",
            "before table",
            "| a | b |",
            "| --- | --- |",
            "| 1 | 2 |",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(
            chunks.some((chunk) => chunk.headingPath.includes("Heading")),
        ).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
    });

    it("splits an empty fence, a huge code line, and a header-only table as text", () => {
        const fence = `${"`".repeat(40)}\n${"`".repeat(40)}`;
        const longLine = ["```js", "x".repeat(40), "```"].join("\n");
        const table = `| ${"h".repeat(30)} |\n| --- |`;
        for (const text of [fence, longLine, table]) {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 10,
                overlapTokens: 0,
                countTokens: countCodePoints,
            });
            expect(chunks.length).toBeGreaterThan(1);
            expect(chunks.every((chunk) => chunk.tokenCount <= 10)).toBe(true);
            const covered = chunks.map((chunk) => chunk.text).join("");
            expect(
                covered.includes("x".repeat(10)) ||
                    text === fence ||
                    text === table,
            ).toBe(true);
        }
    });

    it("keeps a tilde fence, an ordered list, and a level-two setext heading", () => {
        const text = [
            "Second",
            "---",
            "",
            "1. first item",
            "2. second item",
            "",
            "~~~",
            "code",
            "~~~",
            "",
            "## Title ##",
            "",
            "Done.",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(chunks[0]?.headingPath).toEqual(["Second"]);
        expect(
            chunks.some((chunk) => chunk.headingPath.includes("Title")),
        ).toBe(true);
    });

    it("does not let overlap start inside a fenced code block", () => {
        const text = [
            "Alpha beta. Gamma delta.",
            "",
            "```js",
            "const value = 1;",
            "```",
            "",
            "Epsilon zeta. Eta theta.",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 12,
            overlapTokens: 8,
            countTokens: countWords,
        });
        expect(chunks.every((chunk) => chunk.tokenCount <= 12)).toBe(true);
        const fenceStart = text.indexOf("```js");
        const fenceEnd = text.indexOf("```", fenceStart + 3) + 3;
        for (const chunk of chunks) {
            const startsInside =
                chunk.start > fenceStart && chunk.start < fenceEnd;
            expect(startsInside).toBe(false);
        }
    });

    it("keeps a trailing heading with the paragraph it follows", () => {
        const text = "Hello there.\n\n# End\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.text).toBe(text);
        expect(chunks[0]?.headingPath).toEqual([]);
    });

    it("moves a heading onto a prefix of the next paragraph", () => {
        const text = "Hi.\n\n# Title\n\nAlpha beta gamma delta.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 5,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks[0]?.text.startsWith("Hi.")).toBe(true);
        expect(chunks[0]?.text).toContain("# Title");
        expect(chunks[0]?.text.includes("delta")).toBe(false);
        expect(chunks.every((chunk) => chunk.tokenCount <= 5)).toBe(true);
    });

    it("does not overlap a chunk that reopened a code fence", () => {
        const text = [
            "```js",
            "alpha",
            "beta",
            "gamma",
            "delta",
            "```",
            "",
            "After the fence.",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 24,
            overlapTokens: 8,
            countTokens: countCodePoints,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every((chunk) => chunk.tokenCount <= 24)).toBe(true);
        expect(
            chunks.some((chunk) => chunk.text.includes("After the fence.")),
        ).toBe(true);
    });

    it("rejects a backtick inside a fence info string and a short closing fence", () => {
        const info = "```js`nope\nhello\n";
        const shortClose = "````js\ncode\n```\nstill code\n````\n";
        const mixed = "```js\ncode\n```~\n````\n";
        for (const text of [info, shortClose, mixed]) {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 80,
                overlapTokens: 0,
                countTokens: countWords,
            });
            const joined = chunks.map((chunk) => chunk.text).join("");
            expect(joined).toContain(text === info ? "hello" : "code");
            expect(chunks.every((chunk) => chunk.tokenCount <= 80)).toBe(true);
        }
        expect(() =>
            chunkMarkdown({
                text: 4 as unknown as string,
                maxTokens: 10,
                overlapTokens: 0,
            }),
        ).toThrow(/expected "options.text" to be a string/);
    });

    it("stops a paragraph before a thematic break, a heading, and a table row", () => {
        const text = [
            "paragraph line",
            "still the paragraph",
            "---",
            "before table",
            "| a | b |",
            "| --- | --- |",
            "not a row",
            "# Later",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(parseMarkdownBlocks(text).map((block) => block.kind)).toEqual([
            "heading",
            "paragraph",
            "table",
            "paragraph",
            "heading",
        ]);
    });

    it("splits a heading that is longer than maxTokens", () => {
        const text = `# ${"word ".repeat(12)}`;
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
        expect(chunks[0]?.headingPath.at(-1)?.startsWith("word")).toBe(true);
    });

    it("splits a code line that cannot fit inside its fence", () => {
        const text = ["```js", "x".repeat(40), "beta", "```"].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 16,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.map((chunk) => chunk.text).join("")).toContain("beta");
        expect(chunks.every((chunk) => chunk.tokenCount <= 16)).toBe(true);
    });

    it("splits a fence nested in a list item when that fence exceeds the budget", () => {
        const text = [
            "- intro",
            "",
            "  ```js",
            "  alpha",
            "  beta",
            "  gamma",
            "  delta",
            "  ```",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 24,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.some((chunk) => chunk.text.includes("```js"))).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 24)).toBe(true);
    });

    it("keeps a blank line inside a blockquote and stops a list at the end of the file", () => {
        const quoted = "> one\n\n> two\n";
        const list = "- item\n\n";
        const table = "| a | b |\n| --- | --- |\n## stop\n";
        for (const text of [quoted, list, table]) {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 30,
                overlapTokens: 0,
                countTokens: countWords,
            });
            expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        }
    });

    it("keeps trailing headings with the paragraph when they fit", () => {
        const text = [
            "Alpha beta gamma delta epsilon.",
            "",
            "Hi.",
            "",
            "# End",
            "",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 5,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const last = chunks.at(-1);
        expect(last?.text).toContain("Hi.");
        expect(last?.text).toContain("# End");
        expect(chunks.every((chunk) => chunk.tokenCount <= 5)).toBe(true);
    });

    it("closes the chunk before a run of headings that does not fit", () => {
        const text = ["Alpha beta.", "", "# One", "", "# Two", ""].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks[0]?.text).toContain("Alpha beta.");
        expect(chunks[0]?.text).not.toContain("# One");
        expect(chunks.some((chunk) => chunk.text.includes("# Two"))).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
    });

    it("keeps a list whose first line looks like a table header", () => {
        const text = "- | a | b |\n| --- | --- |\n| c | d |\n| e | f |\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 40,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[1]?.text.startsWith("- | a | b |")).toBe(false);
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(chunks.every((chunk) => chunk.tokenCount <= 40)).toBe(true);
    });

    it("stops a list at a thematic break and a table at a fence or heading", () => {
        const list = "- item\n---\nAfter.\n";
        const fence = [
            "| a | b |",
            "| --- | --- |",
            "```js | extra",
            "code",
            "```",
            "",
        ].join("\n");
        const heading = "| a | b |\n| --- | --- |\n# Title | note\n";
        for (const text of [list, fence, heading]) {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 40,
                overlapTokens: 0,
                countTokens: countWords,
            });
            expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
            expect(chunks.every((chunk) => chunk.tokenCount <= 40)).toBe(true);
        }
        expect(
            chunkMarkdown({
                text: list,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }).some((chunk) => chunk.text.includes("---")),
        ).toBe(true);
    });

    it("splits a later code line or table row that cannot fit its wrapper", () => {
        const fence = ["```js", "x".repeat(40), "y".repeat(40), "```"].join(
            "\n",
        );
        const table = [
            "| h |",
            "| --- |",
            `| ${"a".repeat(40)} |`,
            `| ${"b".repeat(40)} |`,
        ].join("\n");
        for (const text of [fence, table]) {
            const chunks = chunkMarkdown({
                text,
                maxTokens: 16,
                overlapTokens: 0,
                countTokens: countCodePoints,
            });
            expect(chunks.length).toBeGreaterThan(1);
            expect(
                chunks.some((chunk) =>
                    chunk.text.includes(text === fence ? "yyyy" : "bbbb"),
                ),
            ).toBe(true);
            expect(chunks.every((chunk) => chunk.tokenCount <= 16)).toBe(true);
        }
    });

    it("splits an unclosed fence that exceeds the budget", () => {
        const text = `\`\`\`js\n${"word ".repeat(30)}`;
        const chunks = chunkMarkdown({
            text,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[0]?.text.startsWith("```js")).toBe(true);
        expect(chunks.every((chunk) => chunk.tokenCount <= 8)).toBe(true);
    });

    it("ends a paragraph at a star thematic break", () => {
        const text = "paragraph line\n***\nafter\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
    });

    it("uses the heading path at the overlapped start", () => {
        const text = [
            "# A",
            "",
            "Alpha beta. Gamma delta.",
            "",
            "# B",
            "",
            "Epsilon zeta. Eta theta.",
            "",
        ].join("\n");
        const chunks = chunkMarkdown({
            text,
            maxTokens: 8,
            overlapTokens: 6,
            countTokens: countWords,
        });
        const overlapped = chunks[1];
        expect(overlapped?.text.startsWith("# A")).toBe(true);
        expect(overlapped?.start).toBe(0);
        expect(overlapped?.headingPath).toEqual(["A"]);
        expect(overlapped?.tokenCount).toBeLessThanOrEqual(8);
    });

    it("uses sentence overlap when both chunks are exact slices", () => {
        const text = "Alpha beta. Gamma delta. Epsilon zeta.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 4,
            overlapTokens: 2,
            countTokens: countWords,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[1]?.start).toBeLessThan(
            chunkMarkdown({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            })[1]?.start ?? 0,
        );
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
    });

    it("returns a document that already fits as one unchanged chunk", () => {
        const text = "# Guide\n\nHello there.\n";
        const chunks = chunkMarkdown({
            text,
            maxTokens: 1_000,
            overlapTokens: 0,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.text).toBe(text);
        expect(chunks[0]?.start).toBe(0);
        expect(chunks[0]?.end).toBe(text.length);
        expect(chunks[0]?.headingPath).toEqual(["Guide"]);
        expect(chunks[0]?.tokenCount).toBe(estimateTokenCount(text));
    });

    it("counts a near-linear amount of text when many short paragraphs fit in one large budget", () => {
        const text = repeatedParagraphs(1024);
        const measured = measureCountTokens(estimateTokenCount);
        const chunks = chunkMarkdown({
            text,
            maxTokens: 1_000_000,
            overlapTokens: 0,
            countTokens: measured.countTokens,
        });
        expect(chunks).toHaveLength(1);
        expect(chunks[0]?.text).toBe(text);
        // A linear pack would re-count a growing prefix, about half the
        // paragraph count times the document length. The all-fit path
        // should count the document only a handful of times.
        expect(measured.charactersCounted()).toBeLessThan(text.length * 8);
    });

    it("counts a near-linear amount of text when packing many short paragraphs into a few large chunks", () => {
        const text = repeatedParagraphs(1024);
        const maxTokens = Math.max(1, Math.ceil(estimateTokenCount(text) / 2));
        const measured = measureCountTokens(estimateTokenCount);
        const chunks = chunkMarkdown({
            text,
            maxTokens,
            overlapTokens: 0,
            countTokens: measured.countTokens,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every((chunk) => chunk.tokenCount <= maxTokens)).toBe(
            true,
        );
        expect(
            chunks.map((chunk) => text.slice(chunk.start, chunk.end)).join(""),
        ).toBe(text);
        // Linear packing of two half-sized groups is about a quarter of the
        // paragraph count times the document length. Bisection stays well
        // below that.
        expect(measured.charactersCounted()).toBeLessThan(text.length * 64);
    });

    it("counts a near-linear amount of text when splitting a long fence under a large budget", () => {
        const lineCount = 1024;
        const lines = Array.from(
            { length: lineCount },
            (_, index) => `const value${index} = ${index};`,
        );
        const text = "```js\n" + lines.join("\n") + "\n```\n";
        const maxTokens = Math.max(8, Math.ceil(estimateTokenCount(text) / 2));
        const measured = measureCountTokens(estimateTokenCount);
        const chunks = chunkMarkdown({
            text,
            maxTokens,
            overlapTokens: 0,
            countTokens: measured.countTokens,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every((chunk) => chunk.tokenCount <= maxTokens)).toBe(
            true,
        );
        expect(measured.charactersCounted()).toBeLessThan(text.length * 64);
    });

    it("counts a near-linear amount of text when splitting a long table under a large budget", () => {
        const rowCount = 1024;
        const rows = Array.from(
            { length: rowCount },
            (_, index) => `| item${index} | ${index} |`,
        );
        const text = `| name | cost |\n| ---- | ---- |\n${rows.join("\n")}\n`;
        const maxTokens = Math.max(8, Math.ceil(estimateTokenCount(text) / 2));
        const measured = measureCountTokens(estimateTokenCount);
        const chunks = chunkMarkdown({
            text,
            maxTokens,
            overlapTokens: 0,
            countTokens: measured.countTokens,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every((chunk) => chunk.tokenCount <= maxTokens)).toBe(
            true,
        );
        expect(measured.charactersCounted()).toBeLessThan(text.length * 64);
    });
    it("closes a chunk before a word that does not fit instead of cutting the word", () => {
        const countCharacters = (text: string) => text.length;
        const chunks = chunkMarkdown({
            text: "alpha beta gamma delta epsilon zeta eta theta\n",
            maxTokens: 24,
            overlapTokens: 0,
            countTokens: countCharacters,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "alpha beta gamma delta ",
            "epsilon zeta eta theta\n",
        ]);
        const heading = chunkMarkdown({
            text: "# Title\n\nalpha beta gamma delta epsilon\n",
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countCharacters,
        });
        expect(heading.map((chunk) => chunk.text)).toEqual([
            "# Title\n\nalpha beta ",
            "gamma delta epsilon\n",
        ]);
    });

    it("still cuts inside a word that is longer than the whole ceiling", () => {
        const chunks = chunkMarkdown({
            text: "abcdefghijklmnopqrstuvwxyz\n",
            maxTokens: 10,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(
            "abcdefghijklmnopqrstuvwxyz\n",
        );
        expect(chunks.every((chunk) => chunk.tokenCount <= 10)).toBe(true);
    });

    it("never cuts a short word, however the prose and ceiling fall", () => {
        const word = fc.stringMatching(/^[a-z]{1,6}$/u);
        const paragraph = fc
            .array(word, { minLength: 1, maxLength: 40 })
            .map((words) => words.join(" "));
        const blocks = fc
            .array(paragraph, { minLength: 1, maxLength: 6 })
            .map((paragraphs) => `${paragraphs.join("\n\n")}\n`);
        fc.assert(
            fc.property(
                blocks,
                fc.integer({ min: 12, max: 80 }),
                fc.nat(6),
                (text, maxTokens, overlap) => {
                    const chunks = chunkMarkdown({
                        text,
                        maxTokens,
                        overlapTokens: Math.min(overlap, maxTokens - 1),
                        countTokens: (value) => value.length,
                    });
                    for (const chunk of chunks) {
                        const before = text[chunk.end - 1] ?? "";
                        const after = text[chunk.end] ?? "";
                        expect(
                            /[a-z]/u.test(before) && /[a-z]/u.test(after),
                        ).toBe(false);
                    }
                },
            ),
            { numRuns: 200, seed: 20_261_130 },
        );
    });

    it("closes and reopens a fence with the document's own line break", () => {
        const body = "const a = 1;\r\nconst b = 2;\r\nconst c = 3;\r\n";
        const text = `\`\`\`js\r\n${body}\`\`\`\r\n`;
        const chunks = chunkMarkdown({
            text,
            maxTokens: 34,
            overlapTokens: 0,
            countTokens: (value) => value.length,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "```js\r\nconst a = 1;\r\n```\r\n",
            "```js\r\nconst b = 2;\r\n```\r\n",
            "```js\r\nconst c = 3;\r\n```\r\n",
        ]);
        for (const chunk of chunks) {
            expect(chunk.text.replaceAll("\r\n", "")).not.toContain("\n");
        }
    });

    it("keeps the counted text per chunk flat as the document grows", () => {
        const prose = (sentences: number) =>
            "The quick brown fox jumps over the lazy dog. ".repeat(sentences);
        const countedPerCharacter = (text: string) => {
            const measured = measureCountTokens(estimateTokenCount);
            chunkMarkdown({
                text,
                maxTokens: 200,
                overlapTokens: 20,
                countTokens: measured.countTokens,
            });
            return measured.charactersCounted() / text.length;
        };
        // Bisection from the middle of the document counted half of it for
        // every chunk, so this ratio grew with the document. A doubling
        // search keeps it flat.
        const small = countedPerCharacter(prose(150));
        const large = countedPerCharacter(prose(1200));
        expect(large).toBeLessThan(small * 1.25);
    });
});

describe("chunkMarkdown blocks around lists, quotes, and tables", () => {
    it("moves a heading that does not fit after content into the next chunk whole", () => {
        const heading = `## ${Array.from({ length: 25 }, (_, index) => `head${index}`).join(" ")}`;
        const markdown = `Para one has content here and more.\n\n${heading}\n\nBody text.\n`;
        expect(
            chunkMarkdown({
                text: markdown,
                maxTokens: 50,
                overlapTokens: 0,
            }).map((chunk) => chunk.text),
        ).toEqual([
            "Para one has content here and more.\n\n",
            `${heading}\n\nBody text.\n`,
        ]);
    });

    it("cuts a heading longer than maxTokens only at the start of a chunk", () => {
        const heading = `## ${Array.from({ length: 25 }, (_, index) => `head${index}`).join(" ")}`;
        const markdown = `Para one has content here and more.\n\n${heading}\n\nBody text.\n`;
        for (const maxTokens of [30, 40]) {
            const chunks = chunkMarkdown({
                text: markdown,
                maxTokens,
                overlapTokens: 0,
            });
            expect(chunks[0]?.text).toBe(
                "Para one has content here and more.\n\n",
            );
            expect(chunks[1]?.text.startsWith("## head0 ")).toBe(true);
            expect(chunks.map((chunk) => chunk.text).join("")).toBe(markdown);
        }
    });

    it("lets a paragraph after a list be chunked apart from the list", () => {
        const chunks = chunkMarkdown({
            text: "- one two three\n\nfour five six seven\n",
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "- one two three\n\n",
            "four five six seven\n",
        ]);
    });

    it("repeats the header of a table whose delimiter row has one hyphen per cell", () => {
        const rows = Array.from(
            { length: 6 },
            (_, index) => `| r${index} | v${index} |`,
        ).join("\n");
        const chunks = chunkMarkdown({
            text: `| a | b |\n|-|-|\n${rows}\n`,
            maxTokens: 16,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.length).toBe(3);
        for (const chunk of chunks) {
            expect(chunk.text.startsWith("| a | b |\n|-|-|\n")).toBe(true);
        }
    });

    it("reopens a fence inside a blockquote with the quote marker", () => {
        const lines = Array.from({ length: 6 }, (_, index) => `> x${index}();`);
        const chunks = chunkMarkdown({
            text: `> \`\`\`js\n${lines.join("\n")}\n> \`\`\`\n`,
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "> ```js\n> x0();\n> x1();\n> ```\n",
            "> ```js\n> x2();\n> x3();\n> ```\n",
            "> ```js\n> x4();\n> x5();\n> ```\n",
        ]);
    });

    it("reopens a fence inside a list item at the item's indent", () => {
        const lines = Array.from({ length: 4 }, (_, index) => `  x${index}();`);
        const chunks = chunkMarkdown({
            text: `- item\n\n  \`\`\`js\n${lines.join("\n")}\n  \`\`\`\n`,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "- item\n\n",
            "  ```js\n  x0();\n  x1();\n  ```\n",
            "  ```js\n  x2();\n  x3();\n  ```\n",
        ]);
    });

    it("keeps a fence in a blockquote whole in every chunk, overlap included", () => {
        const markdown =
            "> Intro one. Intro two.\n>\n> ```\n> a. b. c.\n> ```\n\nAfter one. After two. After three.\n";
        for (const maxTokens of [8, 10, 12, 14]) {
            const chunks = chunkMarkdown({
                text: markdown,
                maxTokens,
                overlapTokens: 6,
                countTokens: countWords,
            });
            for (const chunk of chunks) {
                if (chunk.text.includes("c.")) {
                    expect(chunk.text).toContain("> ```\n> a. b. c.\n> ```\n");
                }
            }
        }
    });

    it("drops a chunk that would hold only whitespace", () => {
        const chunks = chunkMarkdown({
            text: `alpha${" ".repeat(200)}beta\n`,
            maxTokens: 10,
            overlapTokens: 0,
        });
        expect(chunks.map((chunk) => chunk.text.trim())).toEqual([
            "alpha",
            "beta",
        ]);
        expect(chunks.map((chunk) => chunk.index)).toEqual([0, 1]);
    });
});
