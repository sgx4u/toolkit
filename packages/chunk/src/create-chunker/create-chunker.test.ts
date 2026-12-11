import { describe, expect, it } from "vitest";
import { chunkText, createChunker, estimateTokenCount } from "../index.js";

function countWords(text: string): number {
    const trimmed = text.trim();
    if (trimmed.length === 0) return 0;
    return trimmed.split(/\s+/).length;
}

describe("createChunker", () => {
    it("binds sizes and still lets a call replace them", () => {
        const chunker = createChunker({
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const bound = chunker.chunkText({ text: "One two. Three four." });
        expect(bound).toHaveLength(2);

        const overridden = chunker.chunkText({
            text: "One two. Three four.",
            maxTokens: 8,
        });
        expect(overridden).toHaveLength(1);
    });

    it("ignores an explicit undefined size and keeps the bound default", () => {
        const chunker = createChunker({
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const chunks = chunker.chunkText({
            text: "One two. Three four.",
            maxTokens: undefined,
        } as unknown as Parameters<typeof chunker.chunkText>[0]);
        expect(chunks).toHaveLength(2);

        const truncated = chunker.truncateMarkdownToTokens({
            markdown: "One two three.\n",
            maxTokens: undefined,
            marker: null,
        } as unknown as Parameters<typeof chunker.truncateMarkdownToTokens>[0]);
        expect(truncated.truncated).toBe(true);
        expect(truncated.estimatedTokens).toBeLessThanOrEqual(2);
    });

    it("does not change the package functions or share state between chunkers", () => {
        let firstCalls = 0;
        const first = createChunker({
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: (text) => {
                firstCalls += 1;
                return countWords(text);
            },
        });
        const second = createChunker({
            preset: "openai",
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: () => 1,
        });

        first.chunkText({ text: "One two." });
        const callsAfterFirst = firstCalls;
        second.chunkText({ text: "One two." });
        expect(firstCalls).toBe(callsAfterFirst);

        expect(
            chunkText({ text: "hello", maxTokens: 10, overlapTokens: 0 })[0]
                ?.tokenCount,
        ).toBe(estimateTokenCount("hello"));
        expect(second.chunkText({ text: "abcd" })[0]?.tokenCount).toBe(1);
    });

    it("binds maxTokens and countTokens for truncation", () => {
        const chunker = createChunker({
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const result = chunker.truncateMarkdownToTokens({
            markdown: "One two three.\n",
            marker: null,
        });
        expect(result.truncated).toBe(true);
        expect(result.estimatedTokens).toBeLessThanOrEqual(2);
    });

    it("keeps a stored maxTokens when a later call only sets a preset", () => {
        const chunker = createChunker({
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const text = "One two. Three four.";
        const fromText = chunker.chunkText({ text, preset: "default" });
        const fromMarkdown = chunker.chunkMarkdown({
            text,
            preset: "default",
        });
        expect(fromText).toHaveLength(2);
        expect(fromMarkdown).toHaveLength(2);
    });

    it("keeps a stored overlapTokens when a later call only sets a preset", () => {
        const text = "One two. ".repeat(400);
        const chunker = createChunker({ overlapTokens: 0 });
        const withoutPreset = chunker.chunkText({ text });
        const withPreset = chunker.chunkText({ text, preset: "openai" });
        expect(withoutPreset.length).toBeGreaterThan(1);
        expect(withPreset.map((chunk) => chunk.start)).toEqual(
            withoutPreset.map((chunk) => chunk.start),
        );
    });

    it("applies a call preset's overlap when only maxTokens was stored", () => {
        const text = "One two. ".repeat(400);
        const withDefaultOverlap = createChunker({
            maxTokens: 800,
        }).chunkText({ text });
        const withCallPreset = createChunker({ maxTokens: 800 }).chunkText({
            text,
            preset: "openai",
        });
        expect(withDefaultOverlap.length).toBeGreaterThan(1);
        expect(withCallPreset[1]?.start).toBeLessThan(
            withDefaultOverlap[1]?.start ?? 0,
        );
    });

    it("lets a call preset replace a stored preset when sizes were not set explicitly", () => {
        const text = "One two. ".repeat(400);
        const chunker = createChunker({ preset: "openai" });
        const fromStored = chunker.chunkText({ text });
        const fromCall = chunker.chunkText({ text, preset: "default" });
        expect(fromStored.length).toBeGreaterThan(1);
        expect(fromStored[1]?.start).toBeLessThan(fromCall[1]?.start ?? 0);
    });

    it("throws when a call preset's overlap is not less than a stored maxTokens", () => {
        const chunker = createChunker({ maxTokens: 200 });
        expect(() =>
            chunker.chunkText({ text: "hello", preset: "openai" }),
        ).toThrow(/overlapTokens/);
    });

    it("uses package defaults when no config is passed", () => {
        const chunker = createChunker();
        const text = "# Title\n\nHello.\n";
        const chunks = chunker.chunkMarkdown({
            text,
            maxTokens: 20,
            overlapTokens: 0,
        });
        expect(chunks[0]?.headingPath).toEqual(["Title"]);
        expect(chunks[0]?.tokenCount).toBe(estimateTokenCount(text));
    });

    it("lets a truncation call replace the bound counter, marker, and code lines", () => {
        const chunker = createChunker({
            maxTokens: 30,
            overlapTokens: 0,
            locale: "fr",
        });
        const result = chunker.truncateMarkdownToTokens({
            markdown: "```js\none\ntwo\nthree\nfour\nfive\n```\n",
            maxTokens: 26,
            countTokens: (value) => [...value].length,
            minimumCodeLines: 3,
            marker: null,
        });
        expect(result.markdown).toBe("```js\none\ntwo\nthree\n```\n");
        expect(result.estimatedTokens).toBeLessThanOrEqual(26);
    });

    it("uses the default marker when a truncation call omits it", () => {
        const chunker = createChunker({
            maxTokens: 12,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const result = chunker.truncateMarkdownToTokens({
            markdown: [
                "Alpha beta gamma.",
                "",
                "Delta epsilon zeta.",
                "",
                "Eta theta iota.",
                "",
                "Kappa lambda mu.",
                "",
                "Nu xi omicron.",
                "",
            ].join("\n"),
        });
        expect(result.truncated).toBe(true);
        expect(result.markdown).toContain("<!-- truncated:");
        expect(result.estimatedTokens).toBeLessThanOrEqual(12);
    });

    it("lets a truncation call replace the bound locale", () => {
        const markdown = "Πώς είσαι; Καλά είμαι.\n\nNext paragraph here.\n";
        const chunker = createChunker({
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
            locale: "en",
        });
        const fromBound = chunker.truncateMarkdownToTokens({
            markdown,
            marker: null,
        });
        const fromCall = chunker.truncateMarkdownToTokens({
            markdown,
            marker: null,
            locale: "el",
        });
        expect(fromCall.markdown).toBe("Πώς είσαι; ");
        expect(fromBound.markdown).not.toBe(fromCall.markdown);
    });

    it("rejects null where only undefined keeps a stored default", () => {
        expect(() =>
            createChunker({
                countTokens: null as unknown as (text: string) => number,
            }),
        ).toThrow(
            /expected "config.countTokens" to be a function, but received null/,
        );
        expect(() =>
            createChunker({ locale: null as unknown as string }),
        ).toThrow(/expected "config.locale" to be a string, but received null/);

        const chunker = createChunker({ maxTokens: 20, overlapTokens: 0 });
        expect(() =>
            chunker.truncateMarkdownToTokens({
                markdown: "Hello there.\n",
                maxTokens: null as unknown as number,
            }),
        ).toThrow(
            /expected "options.maxTokens" to be a positive integer, but received null/,
        );
        expect(() =>
            chunker.truncateMarkdownToTokens({
                markdown: "Hello there.\n",
                locale: null as unknown as string,
            }),
        ).toThrow(
            /expected "options.locale" to be a string, but received null/,
        );
    });

    it("throws at creation when the stored sizes cannot be used", () => {
        expect(() => createChunker({ maxTokens: 10 })).toThrow(RangeError);
        expect(() => createChunker([] as never)).toThrow(TypeError);
        expect(() => createChunker({ locale: "not a locale !!!" })).toThrow(
            /locale/,
        );
    });
});

describe("createChunker truncation errors", () => {
    it("names truncateMarkdownToTokens when a stored counter returns a bad number", () => {
        const chunker = createChunker({ countTokens: () => -1 });
        expect(() =>
            chunker.truncateMarkdownToTokens({ markdown: "x" }),
        ).toThrow(
            'truncateMarkdownToTokens: expected "options.countTokens" to return a non-negative finite number, but received -1.',
        );
    });
});
