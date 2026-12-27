import { describe, expect, it } from "vitest";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { truncateMarkdownToTokens } from "./truncate-markdown-to-tokens.js";
import type { TruncateMarkdownToTokensResultType } from "./truncate-markdown-to-tokens.type.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;
const cut = (): string => "[cut]";
const fourBlocks = "A b c d.\n\nE f g h.\n\nI j k l.\n\nM n o p.";

function expectWithinLimit(
    result: TruncateMarkdownToTokensResultType,
    maxTokens: number,
    countTokens = countWords,
): void {
    expect(result.tokenCount).toBe(countTokens(result.markdown));
    expect(result.tokenCount).toBeLessThanOrEqual(maxTokens);
}

describe("truncateMarkdownToTokens", () => {
    it.each([
        ["a fence", "Hi\n\n```\nx\n```\n", 13],
        ["a heading", "Intro.\n\n# Title\n", 15],
        ["a table", "Hi\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n", 37],
        ["text", "Hello world\n\nSecond block\n", 25],
    ])(
        "keeps every block when only the whitespace at the end does not fit, with %s last",
        (_kind, markdown, maxTokens) => {
            expect(
                truncateMarkdownToTokens({
                    markdown,
                    maxTokens,
                    countTokens: (text) => text.length,
                }),
            ).toEqual({
                markdown: markdown.trimEnd(),
                truncated: true,
                omittedBlocks: 0,
                tokenCount: maxTokens,
            });
        },
    );

    it("does not count a text block as kept in part when every sentence of it fits", () => {
        // The whole block misses by the one more digit the marker needs for it.
        const countLetters = (text: string): number => text.length;
        const marker = ({ blocks }: { blocks: number }): string =>
            "x".repeat(blocks === 1 ? 3 : 1);
        const result = truncateMarkdownToTokens({
            markdown: "Aa.\n\nBb. Cc.\n\nDd.",
            maxTokens: 15,
            countTokens: countLetters,
            marker,
        });

        expect(result).toEqual({
            markdown: "Aa.\n\nBb.\n\nx",
            truncated: true,
            omittedBlocks: 2,
            tokenCount: 11,
        });
    });

    it("returns a document that fits unchanged", () => {
        const markdown = "# A\n\nOne two.\n\nThree four.";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 6,
            countTokens: countWords,
        });

        expect(result).toEqual({
            markdown,
            truncated: false,
            omittedBlocks: 0,
            tokenCount: 6,
        });
        expect(result.markdown).toBe(markdown);
    });

    it("keeps whole blocks and adds the default marker", () => {
        const result = truncateMarkdownToTokens({
            markdown: fourBlocks,
            maxTokens: 14,
            countTokens: countWords,
        });

        expect(result.markdown).toBe(
            "A b c d.\n\n<!-- truncated: 3 blocks, ~12 tokens omitted -->",
        );
        expect(result.truncated).toBe(true);
        expect(result.omittedBlocks).toBe(3);
        expectWithinLimit(result, 14);
        expect(result.tokenCount).toBe(12);
    });

    it("passes the omitted blocks and tokens to a custom marker", () => {
        const result = truncateMarkdownToTokens({
            markdown: fourBlocks,
            maxTokens: 9,
            countTokens: countWords,
            marker: ({ blocks, tokens }) => `[${blocks}/${tokens}]`,
        });

        expect(result.markdown).toBe("A b c d.\n\nE f g h.\n\n[2/8]");
        expect(result.omittedBlocks).toBe(2);
        expectWithinLimit(result, 9);
    });

    it("gives the kept part alone for an empty marker", () => {
        const result = truncateMarkdownToTokens({
            markdown: fourBlocks,
            maxTokens: 9,
            countTokens: countWords,
            marker: () => "",
        });

        expect(result.markdown).toBe("A b c d.\n\nE f g h.");
        expect(result.omittedBlocks).toBe(2);
        expectWithinLimit(result, 9);
    });

    it("gives an empty result when nothing is kept and the marker is empty", () => {
        const result = truncateMarkdownToTokens({
            markdown: "Alpha beta gamma delta.",
            maxTokens: 1,
            countTokens: countWords,
            marker: () => "",
        });

        expect(result).toEqual({
            markdown: "",
            truncated: true,
            omittedBlocks: 1,
            tokenCount: 0,
        });
    });

    it("keeps the sentences of a text block that still fit", () => {
        const result = truncateMarkdownToTokens({
            markdown:
                "Intro words here.\n\nOne two three. Four five six. Seven eight nine.",
            maxTokens: 8,
            countTokens: countWords,
            marker: ({ blocks, tokens }) => `[${blocks}:${tokens}]`,
        });

        expect(result.markdown).toBe(
            "Intro words here.\n\nOne two three.\n\n[1:6]",
        );
        expect(result.omittedBlocks).toBe(1);
        expectWithinLimit(result, 8);
    });

    it("leaves out a fence whole even when some of its lines would fit", () => {
        const result = truncateMarkdownToTokens({
            markdown:
                "Intro text.\n\n```js\nconst a = 1;\nconst b = 2;\n```\n\nAfter.",
            maxTokens: 5,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("Intro text.\n\n[cut]");
        expect(result.omittedBlocks).toBe(2);
        expectWithinLimit(result, 5);
    });

    it("leaves out a table whole", () => {
        const result = truncateMarkdownToTokens({
            markdown: "Intro.\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\nAfter.",
            maxTokens: 4,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("Intro.\n\n[cut]");
        expect(result.omittedBlocks).toBe(2);
        expectWithinLimit(result, 4);
    });

    it("drops a heading from the end when its content is left out", () => {
        const result = truncateMarkdownToTokens({
            markdown:
                "Intro.\n\n## Part\n\nLong sentence one two three four five six seven eight.",
            maxTokens: 5,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("Intro.\n\n[cut]");
        expect(result.omittedBlocks).toBe(2);
        expectWithinLimit(result, 5);
    });

    it("gives the marker alone when only headings would be kept", () => {
        const result = truncateMarkdownToTokens({
            markdown: "# Title\n\nOne two three four.",
            maxTokens: 3,
            countTokens: countWords,
            marker: cut,
        });

        expect(result).toEqual({
            markdown: "[cut]",
            truncated: true,
            omittedBlocks: 2,
            tokenCount: 1,
        });
    });

    it("gives the marker alone when not even one sentence fits", () => {
        const result = truncateMarkdownToTokens({
            markdown: "Alpha beta gamma delta.",
            maxTokens: 1,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("[cut]");
        expect(result.omittedBlocks).toBe(1);
    });

    it("keeps a heading when sentences of the next paragraph are kept", () => {
        const result = truncateMarkdownToTokens({
            markdown: "# Title\n\nOne two. Three four five six.",
            maxTokens: 5,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("# Title\n\nOne two.\n\n[cut]");
        expect(result.omittedBlocks).toBe(1);
        expectWithinLimit(result, 5);
    });

    it("handles \\r\\n line breaks", () => {
        const result = truncateMarkdownToTokens({
            markdown: "A b c d.\r\n\r\nE f g h.\r\n\r\nI j k l.",
            maxTokens: 6,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe("A b c d.\n\n[cut]");
        expect(result.omittedBlocks).toBe(2);
    });

    it("keeps the invariants with the default token counter", () => {
        const markdown = Array.from(
            { length: 60 },
            (_, index) =>
                `## Section ${index}\n\nThis is the first sentence of section ${index}. Here is a second one.`,
        ).join("\n\n");
        const result = truncateMarkdownToTokens({ markdown, maxTokens: 100 });

        expect(result.truncated).toBe(true);
        expect(result.markdown.endsWith("-->")).toBe(true);
        expectWithinLimit(result, 100, estimateTokenCount);
    });

    it("does not change a frozen arguments object", () => {
        const truncateArguments = Object.freeze({
            markdown: fourBlocks,
            maxTokens: 14,
            countTokens: countWords,
        });

        expect(truncateMarkdownToTokens(truncateArguments).truncated).toBe(
            true,
        );
        expect(truncateArguments.markdown).toBe(fourBlocks);
    });

    it.each([0, -1, 1.5])("throws for a maxTokens of %s", (maxTokens) => {
        expect(() =>
            truncateMarkdownToTokens({ markdown: fourBlocks, maxTokens }),
        ).toThrowError(
            new RangeError(
                `truncateMarkdownToTokens: maxTokens must be a positive integer, received ${maxTokens}`,
            ),
        );
    });

    it("throws when the marker alone does not fit", () => {
        expect(() =>
            truncateMarkdownToTokens({
                markdown: fourBlocks,
                maxTokens: 3,
                countTokens: countWords,
            }),
        ).toThrowError(
            new RangeError(
                "truncateMarkdownToTokens: maxTokens must be at least the token count of the marker, received 3",
            ),
        );
    });

    it("throws the engine's RangeError for an invalid locale", () => {
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "A b c d.",
                maxTokens: 1,
                countTokens: countWords,
                marker: cut,
                locale: "not a locale!",
            }),
        ).toThrowError(RangeError);
    });

    it.each(["\n", "\r\n", "\r"])(
        "does not cut a paragraph at a wrapped line (%j)",
        (lineBreak) => {
            const markdown = [
                "Before you upgrade, make sure that you do not",
                "delete the old data directory until the new",
                "version has started. Then remove it.",
            ].join(lineBreak);
            const truncate = (maxTokens: number): string =>
                truncateMarkdownToTokens({
                    markdown,
                    maxTokens,
                    countTokens: countWords,
                    marker: cut,
                }).markdown;

            expect(truncate(12)).toBe("[cut]");
            expect(truncate(22)).toMatch(/version has started\.\n\n\[cut\]$/);
        },
    );

    it.each([
        ["- One two\n- Three four five", "- One two"],
        ["1. One two.\n2. Three four five.", "1. One two."],
        ["One two\n> Three four five", "One two"],
        ["One two  \nthree four five", "One two"],
        ["One two\\\nthree four five", "One two\\"],
        ["> One two.\n>\n> Three four five", "> One two.\n>"],
        ["    one two\n    three four five", "    one two"],
    ])("keeps the line break that ends a part of %j", (markdown, kept) => {
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: countWords(kept) + 1,
            countTokens: countWords,
            marker: cut,
        });

        expect(result.markdown).toBe(`${kept}\n\n[cut]`);
    });

    it.each(["> One two\n> three four five", "- One two\n  three four five"])(
        "does not cut the wrapped line of %j",
        (markdown) => {
            const result = truncateMarkdownToTokens({
                markdown,
                maxTokens: 5,
                countTokens: countWords,
                marker: cut,
            });

            expect(result.markdown).toBe("[cut]");
        },
    );

    it("writes 1 block in the default marker", () => {
        const result = truncateMarkdownToTokens({
            markdown: "A b.\n\nC d e f g h i j k l m n.",
            maxTokens: 12,
            countTokens: countWords,
        });

        expect(result.markdown).toContain("truncated: 1 block, ~");
    });

    it("does not cut inside an HTML comment, which would stay open", () => {
        const cut = (markdown: string): string =>
            truncateMarkdownToTokens({
                markdown,
                maxTokens: 40,
                countTokens: (text) => text.length,
                marker: () => "[cut]",
            }).markdown;
        const comment = "<!--\nFirst sentence here.\n\nSecond one.\n-->";

        expect(cut(`${comment}\n\nAfter.`)).toBe("[cut]");
        expect(cut(`Intro.\n${comment}`)).toBe("Intro.\n\n[cut]");
        expect(cut(`<!-- a -->\nSee it. ${"X".repeat(40)}.`)).toBe(
            "<!-- a -->\nSee it.\n\n[cut]",
        );
    });
});
