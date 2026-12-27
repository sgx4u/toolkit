import { describe, expect, it } from "vitest";
import { mergeChunks } from "../merge-chunks/merge-chunks.js";
import { expandChunk } from "./expand-chunk.js";

/** Counts the words of a text. */
const countWords = (text: string): number =>
    text.split(/\s+/).filter(Boolean).length;

const text = "One two. Three four. Five six. Seven eight. Nine ten.";

/** Expands the first match of `hit` and returns the wider text. */
function expandText(document: string, hit: string, maxTokens: number): string {
    const start = document.indexOf(hit);

    return expandChunk({
        text: document,
        start,
        end: start + hit.length,
        maxTokens,
        countTokens: countWords,
    }).text;
}

describe("expandChunk", () => {
    it("adds about as much before as after", () => {
        expect(
            expandChunk({
                text,
                start: 21,
                end: 30,
                maxTokens: 6,
                countTokens: countWords,
            }),
        ).toEqual({
            text: "Three four. Five six. Seven eight.",
            start: 9,
            end: 43,
            tokenCount: 6,
        });
    });

    it("gives the room of one side to the other", () => {
        expect(expandText(text, "One two.", 6)).toBe(
            "One two. Three four. Five six.",
        );
        expect(expandText(text, "Nine ten.", 6)).toBe(
            "Five six. Seven eight. Nine ten.",
        );
    });

    it("returns the whole document when it fits", () => {
        expect(expandText(`\n\n${text}\n`, "Five six.", 100)).toBe(text);
    });

    it("returns the chunk alone when there is no room", () => {
        expect(expandText(text, "Five six.", 2)).toBe("Five six.");
    });

    it("prefers whole paragraphs and lines", () => {
        const document = "a b c\n\nd e\n\nhit\n\nf g\n\nh i j";

        expect(expandText(document, "hit", 5)).toBe("d e\n\nhit\n\nf g");
    });

    it("keeps the indent of the first line", () => {
        const document = "top\n    one\n    two\nend";

        expect(expandText(document, "two", 3)).toBe("    one\n    two\nend");
    });

    it("never adds part of a word", () => {
        const countLetters = (value: string): number => value.length;
        const chunk = expandChunk({
            text: "internationalisation hit internationalisation",
            start: 21,
            end: 24,
            maxTokens: 10,
            countTokens: countLetters,
        });

        expect(chunk.text).toBe("hit");
    });

    it("leaves out the whitespace around the chunk", () => {
        expect(
            expandChunk({
                text: "a\n\nhit\n\nb",
                start: 1,
                end: 8,
                maxTokens: 1,
                countTokens: countWords,
            }),
        ).toEqual({ text: "hit", start: 3, end: 6, tokenCount: 1 });
    });

    it("grows around an empty span", () => {
        const chunk = expandChunk({
            text,
            start: 21,
            end: 21,
            maxTokens: 4,
            countTokens: countWords,
        });

        expect(chunk.text).toBe("Three four. Five six.");
    });

    it("cuts words of a language without spaces", () => {
        const chunk = expandChunk({
            text: "今日は晴れです。明日は雨です。週末は曇りです。",
            start: 8,
            end: 15,
            maxTokens: 16,
            countTokens: (value) => value.length,
            locale: "ja",
        });

        expect(chunk.text).toBe("です。明日は雨です。週末は曇り");
    });

    it("counts with the estimate by default", () => {
        const chunk = expandChunk({ text, start: 21, end: 30, maxTokens: 9 });

        expect(chunk.tokenCount).toBeLessThanOrEqual(9);
        expect(chunk.text).toContain("Five six.");
        expect(chunk.text).toBe(text.slice(chunk.start, chunk.end));
    });

    it("gives chunks that mergeChunks can join", () => {
        const expand = (start: number, end: number) =>
            expandChunk({
                text,
                start,
                end,
                maxTokens: 4,
                countTokens: countWords,
            });

        const merged = mergeChunks({
            chunks: [expand(0, 8), expand(21, 30)],
            text,
        });

        expect(merged).toHaveLength(1);
    });

    it("stays within the limit around every word", () => {
        const document =
            "# Title\r\n\r\nOne two, three. Four!\r\n  five six\rseven\n\n\neight nine ten.";

        for (const match of document.matchAll(/\S+/g)) {
            for (let maxTokens = 1; maxTokens < 14; maxTokens += 1) {
                const start = match.index;
                const end = start + match[0].length;
                const chunk = expandChunk({
                    text: document,
                    start,
                    end,
                    maxTokens,
                    countTokens: countWords,
                });

                expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
                expect(chunk.start).toBeLessThanOrEqual(start);
                expect(chunk.end).toBeGreaterThanOrEqual(end);
                expect(chunk.text).toBe(document.slice(chunk.start, chunk.end));
            }
        }
    });

    it("throws when the chunk is above the limit", () => {
        expect(() => expandText(text, "Five six.", 1)).toThrow(
            new RangeError(
                "expandChunk: maxTokens must be at least the token count of the chunk, received 1",
            ),
        );
    });

    it.each([0, -1, 1.5])("throws for maxTokens %s", (maxTokens) => {
        expect(() => expandText(text, "Five six.", maxTokens)).toThrow(
            `expandChunk: maxTokens must be a positive integer, received ${maxTokens}`,
        );
    });

    it.each([-1, 1.5])("throws for start %s", (start) => {
        expect(() =>
            expandChunk({ text, start, end: 8, maxTokens: 9 }),
        ).toThrow(
            `expandChunk: start must be a non-negative integer, received ${start}`,
        );
    });

    it.each([2, 8.5, 1000])("throws for end %s", (end) => {
        expect(() =>
            expandChunk({ text, start: 4, end, maxTokens: 9 }),
        ).toThrow(
            `expandChunk: end must be an integer from start to text.length, received ${end}`,
        );
    });
});

describe("expandChunk with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            expandChunk({
                text: "one two three four five six",
                start: 0,
                end: 3,
                maxTokens: 8,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});
