import { describe, expect, it } from "vitest";
import { chunkSegments } from "./chunk-segments.js";

/** Counts words, so the sizes are easy to check. */
function countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

const pages = [
    { page: 7, text: "One two." },
    { page: 8, text: "Three four." },
    { page: 9, text: "Five six." },
];

describe("chunkSegments", () => {
    it("joins short segments and names them", () => {
        const chunks = chunkSegments({
            segments: pages,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks).toEqual([
            { text: "One two.\nThree four.", start: 0, end: 2, tokenCount: 4 },
            { text: "Five six.", start: 2, end: 3, tokenCount: 2 },
        ]);
        expect(
            chunks.map(({ start, end }) =>
                pages.slice(start, end).map(({ page }) => page),
            ),
        ).toEqual([[7, 8], [9]]);
    });

    it("cuts a segment that does not fit alone, and each part names it", () => {
        const chunks = chunkSegments({
            segments: [
                { text: "Short one." },
                { text: "A first sentence here. A second sentence here." },
                { text: "Last one." },
            ],
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(
            chunks.map(({ text, start, end }) => [text, start, end]),
        ).toEqual([
            ["Short one.", 0, 1],
            ["A first sentence here.", 1, 2],
            ["A second sentence here.", 1, 2],
            ["Last one.", 2, 3],
        ]);
    });

    it("repeats whole segments as overlap", () => {
        const chunks = chunkSegments({
            segments: pages,
            maxTokens: 4,
            overlapTokens: 2,
            countTokens: countWords,
        });

        expect(chunks.map(({ start, end }) => [start, end])).toEqual([
            [0, 2],
            [1, 3],
        ]);
    });

    it("skips a segment without text and keeps the indexes of the rest", () => {
        expect(
            chunkSegments({
                segments: [
                    { text: "" },
                    { text: "One." },
                    { text: " \n" },
                    { text: "Two." },
                ],
                maxTokens: 1,
                overlapTokens: 0,
                countTokens: countWords,
            }),
        ).toEqual([
            { text: "One.", start: 1, end: 2, tokenCount: 1 },
            { text: "Two.", start: 3, end: 4, tokenCount: 1 },
        ]);
    });

    it("gives nothing for no segments or only blank ones", () => {
        expect(chunkSegments({ segments: [] })).toEqual([]);
        expect(chunkSegments({ segments: [{ text: " " }] })).toEqual([]);
    });

    it("holds every segment within the limit, for many sizes", () => {
        const segments = Array.from({ length: 40 }, (_, index) => ({
            text: Array.from(
                { length: (index * 7) % 13 },
                (_word, word) => `w${index}x${word}`,
            ).join(" "),
        }));
        for (const maxTokens of [1, 2, 5, 12, 50, 1000]) {
            const chunks = chunkSegments({
                segments,
                maxTokens,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(
                chunks.flatMap(({ text }) => text.split(/\s+/)).join(" "),
            ).toBe(
                segments
                    .map(({ text }) => text)
                    .filter((text) => text !== "")
                    .join(" "),
            );
            for (const { text, start, end, tokenCount } of chunks) {
                const source = segments.slice(start, end);

                expect(tokenCount).toBeLessThanOrEqual(maxTokens);
                expect(source[0]?.text).toContain(text.split(/\s+/)[0]);
                expect(source.at(-1)?.text).toContain(text.split(/\s+/).at(-1));
            }
        }
    });

    it("throws for a size it cannot use", () => {
        expect(() => chunkSegments({ segments: pages, maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkSegments: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() =>
            chunkSegments({ segments: pages, maxTokens: 2, overlapTokens: 2 }),
        ).toThrow(
            "chunkSegments: overlapTokens must be a non-negative integer below maxTokens, received 2",
        );
    });
});

describe("chunkSegments without overlap", () => {
    it("repeats nothing that the counter gives no tokens", () => {
        const chunks = chunkSegments({
            segments: [
                { text: "one two" },
                { text: "..." },
                { text: "three four" },
            ],
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: (text) => text.match(/\w+/g)?.length ?? 0,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "one two\n...",
            "three four",
        ]);
    });
});

describe("chunkSegments with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            chunkSegments({
                segments: [{ text: "one two three four five six" }],
                maxTokens: 8,
                overlapTokens: 0,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});
