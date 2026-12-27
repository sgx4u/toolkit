import { describe, expect, it } from "vitest";
import type { CountTokensType } from "../types/chunk.type.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { chunkText } from "./chunk-text.js";

const countWords: CountTokensType = (text) =>
    text.trim().split(/\s+/).filter(Boolean).length;

const sampleText = [
    "Intro paragraph with several short sentences. It goes on a little. Then it stops.",
    "Second paragraph\nwith line breaks\nin the middle of it.",
    "Third one is a single long sentence that keeps going and going without any stop for quite a while until the limit forces a cut",
    "Last: tiny.",
].join("\n\n");

function expectInvariants(
    input: string,
    chunks: ReturnType<typeof chunkText>,
    maxTokens: number,
    countTokens: CountTokensType,
): void {
    const covered = new Array<boolean>(input.length).fill(false);
    for (const chunk of chunks) {
        expect(chunk.text).toBe(input.slice(chunk.start, chunk.end));
        expect(chunk.tokenCount).toBe(countTokens(chunk.text));
        expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
        expect(chunk.text).not.toBe("");
        expect(chunk.text).not.toMatch(/^\s*\n/);
        expect(chunk.text).toBe(chunk.text.trimEnd());
        covered.fill(true, chunk.start, chunk.end);
    }
    [...input].forEach((character, index) => {
        if (character.trim() !== "") expect(covered[index]).toBe(true);
    });
}

describe("chunkText", () => {
    it("does not look at the locale of a text that fits", () => {
        expect(
            chunkText({ text: "Hello world.", locale: "not a locale" }),
        ).toHaveLength(1);
    });

    it("takes the bare text, with every default", () => {
        expect(chunkText("Hello world.")).toEqual([
            { text: "Hello world.", start: 0, end: 12, tokenCount: 4 },
        ]);
    });

    it("takes one arguments object", () => {
        expect(
            chunkText({
                text: "One two three. Four five six.",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "One two three.", start: 0, end: 14, tokenCount: 3 },
            { text: "Four five six.", start: 15, end: 29, tokenCount: 3 },
        ]);
    });

    it("returns a text that fits as one chunk, keeping the indent of its first line", () => {
        expect(
            chunkText({
                text: "\n  One two.\n",
                maxTokens: 10,
                countTokens: countWords,
            }),
        ).toEqual([{ text: "  One two.", start: 1, end: 11, tokenCount: 2 }]);
    });

    it("returns no chunk for an empty text or one of only whitespace", () => {
        expect(chunkText("")).toEqual([]);
        expect(chunkText("  \n\t \r\n")).toEqual([]);
        expect(chunkText({ text: "\n\n", maxTokens: 3 })).toEqual([]);
    });

    it("splits at blank lines", () => {
        const text = "one two\n\nthree four\n\nfive six";

        expect(
            chunkText({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "one two\n\nthree four",
                start: 0,
                end: 19,
                tokenCount: 4,
            },
            { text: "five six", start: 21, end: 29, tokenCount: 2 },
        ]);
    });

    it("splits at line breaks", () => {
        const text = "one two\nthree four\nfive six";

        expect(
            chunkText({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "one two\nthree four", start: 0, end: 18, tokenCount: 4 },
            { text: "five six", start: 19, end: 27, tokenCount: 2 },
        ]);
    });

    it("splits at the end of a sentence", () => {
        const text = "One two. Three four. Five six.";

        expect(
            chunkText({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "One two. Three four.", start: 0, end: 20, tokenCount: 4 },
            { text: "Five six.", start: 21, end: 30, tokenCount: 2 },
        ]);
    });

    it("splits at words", () => {
        const text = "one two three four five six";

        expect(
            chunkText({
                text,
                maxTokens: 3,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "one two three", start: 0, end: 13, tokenCount: 3 },
            { text: "four five six", start: 14, end: 27, tokenCount: 3 },
        ]);
    });

    it("splits at single characters when a word does not fit", () => {
        expect(
            chunkText({
                text: "abcdefgh",
                maxTokens: 3,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }),
        ).toEqual([
            { text: "abc", start: 0, end: 3, tokenCount: 3 },
            { text: "def", start: 3, end: 6, tokenCount: 3 },
            { text: "gh", start: 6, end: 8, tokenCount: 2 },
        ]);
    });

    it("cuts at a paragraph boundary rather than a sentence boundary when both are in the second half", () => {
        const text = "Aa bb cc dd.\n\nEe. Ff gg hh. Ii jj kk.";

        expect(
            chunkText({
                text,
                maxTokens: 6,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "Aa bb cc dd.", start: 0, end: 12, tokenCount: 4 },
            { text: "Ee. Ff gg hh.", start: 14, end: 27, tokenCount: 4 },
            { text: "Ii jj kk.", start: 28, end: 37, tokenCount: 3 },
        ]);
    });

    it("repeats whole sentences as overlap, at most overlapTokens", () => {
        const text = "One two. Three four. Five six. Seven eight. Nine ten.";

        expect(
            chunkText({
                text,
                maxTokens: 6,
                overlapTokens: 3,
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "One two. Three four. Five six.",
                start: 0,
                end: 30,
                tokenCount: 6,
            },
            {
                text: "Five six. Seven eight. Nine ten.",
                start: 21,
                end: 53,
                tokenCount: 6,
            },
        ]);
    });

    it("never repeats more than overlapTokens", () => {
        for (const overlapTokens of [1, 2, 3, 5]) {
            const chunks = chunkText({
                text: sampleText,
                maxTokens: 8,
                overlapTokens,
                countTokens: countWords,
            });

            chunks.slice(1).forEach((chunk, index) => {
                const repeated = sampleText.slice(
                    chunk.start,
                    chunks[index]!.end,
                );
                expect(countWords(repeated)).toBeLessThanOrEqual(overlapTokens);
            });
        }
    });

    it("gives chunks that do not overlap, in order, with overlapTokens 0", () => {
        const chunks = chunkText({
            text: sampleText,
            maxTokens: 6,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.length).toBeGreaterThan(3);
        chunks.slice(1).forEach((chunk, index) => {
            expect(chunk.start).toBeGreaterThanOrEqual(chunks[index]!.end);
        });
    });

    it.each([3, 5, 8, 12])(
        "keeps every invariant at maxTokens %i",
        (maxTokens) => {
            for (const overlapTokens of [0, 2]) {
                expectInvariants(
                    sampleText,
                    chunkText({
                        text: sampleText,
                        maxTokens,
                        overlapTokens,
                        countTokens: countWords,
                    }),
                    maxTokens,
                    countWords,
                );
            }
        },
    );

    it("reads \\r\\n line breaks", () => {
        const text = "one two\r\n\r\nthree four\r\n\r\nfive six";

        expect(
            chunkText({
                text,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "one two\r\n\r\nthree four",
                start: 0,
                end: 21,
                tokenCount: 4,
            },
            { text: "five six", start: 25, end: 33, tokenCount: 2 },
        ]);
    });

    it("keeps the invariants with the default options on a long text", () => {
        const text = Array.from(
            { length: 400 },
            (_, index) => `Sentence number ${index} is here.`,
        ).join(" ");
        const chunks = chunkText(text);

        expect(chunks.length).toBeGreaterThan(1);
        expectInvariants(text, chunks, 800, estimateTokenCount);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => chunkText({ text: "a", maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkText: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() => chunkText({ text: "", maxTokens: 1.5 })).toThrow(
            new RangeError(
                "chunkText: maxTokens must be a positive integer, received 1.5",
            ),
        );
    });

    it("throws a RangeError for a bad overlapTokens", () => {
        expect(() =>
            chunkText({ text: "a", maxTokens: 5, overlapTokens: 5 }),
        ).toThrow(
            new RangeError(
                "chunkText: overlapTokens must be a non-negative integer below maxTokens, received 5",
            ),
        );
        expect(() =>
            chunkText({ text: "a", maxTokens: 5, overlapTokens: -1 }),
        ).toThrow(
            new RangeError(
                "chunkText: overlapTokens must be a non-negative integer below maxTokens, received -1",
            ),
        );
    });

    it("throws a RangeError when one character does not fit", () => {
        expect(() =>
            chunkText({
                text: "ab",
                maxTokens: 1,
                countTokens: (text) => text.length * 2,
            }),
        ).toThrow(
            new RangeError(
                "chunkText: maxTokens must be at least the token count of one character, received 1",
            ),
        );
    });

    it("throws the engine's RangeError for an invalid locale", () => {
        expect(() =>
            chunkText({
                text: "one two three",
                maxTokens: 2,
                locale: "not a locale",
                countTokens: countWords,
            }),
        ).toThrow(RangeError);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: sampleText,
            maxTokens: 6,
            overlapTokens: 2,
            countTokens: countWords,
        });
        const copy = { ...input };
        const chunks = chunkText(input);

        expect(chunks.length).toBeGreaterThan(1);
        expect(input).toEqual(copy);
        expect(input.text).toBe(sampleText);
    });

    it("splits a text of very many lines", () => {
        const text = "A line of a log.\n".repeat(130_000);
        const chunks = chunkText({ text, maxTokens: 100, overlapTokens: 0 });

        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[0]!.start).toBe(0);
    }, 30_000);

    it("cuts at a lone \\r as at a line break", () => {
        expect(
            chunkText({
                text: "Aa. Bb.\r\rCc. Dd.",
                maxTokens: 14,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }).map((chunk) => chunk.text),
        ).toEqual(["Aa. Bb.", "Cc. Dd."]);
    });
});

describe("chunkText punctuation", () => {
    it("starts no chunk with the mark of the sentence before it", () => {
        const chunks = chunkText({
            text: "The deployment failed during the last step. Restart the worker.",
            maxTokens: 42,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "The deployment failed during the last",
            "step. Restart the worker.",
        ]);
    });
});

describe("chunkText with an indent above maxTokens", () => {
    it("names the indent in the error", () => {
        expect(() =>
            chunkText({
                text: `a\n${" ".repeat(30)}hello`,
                maxTokens: 20,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }),
        ).toThrow(
            new RangeError(
                "chunkText: maxTokens must be at least the token count of one character and the indent of its line, received 20",
            ),
        );
    });
});
