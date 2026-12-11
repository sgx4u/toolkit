import { describe, expect, it } from "vitest";
import { createTextSegmenters } from "./text-segmenters.util.js";
import {
    longestNaturalEnd,
    packTextSpans,
    sentenceOverlapStart,
    splitTextToFit,
} from "./split-text.util.js";

describe("split text helpers", () => {
    const segmenters = createTextSegmenters("en");

    it("returns the end that already fits, and nothing for an empty range", () => {
        expect(
            longestNaturalEnd({
                text: "Hello.",
                start: 0,
                end: 6,
                fits: () => true,
                segmenters,
            }),
        ).toBe(6);
        expect(
            longestNaturalEnd({
                text: "Hello.",
                start: 4,
                end: 4,
                fits: () => false,
                segmenters,
            }),
        ).toBeUndefined();
    });

    it("keeps the content start when there is no overlap range", () => {
        expect(
            sentenceOverlapStart({
                text: "Alpha. Beta.",
                rangeStart: 0,
                contentStart: 7,
                contentEnd: 12,
                overlapTokens: 0,
                maxTokens: 4,
                countTokens: (value) => value.length,
                sentenceSegmenter: segmenters.sentence,
            }),
        ).toBe(7);
        expect(
            sentenceOverlapStart({
                text: "Alpha. Beta.",
                rangeStart: 7,
                contentStart: 7,
                contentEnd: 12,
                overlapTokens: 2,
                maxTokens: 4,
                countTokens: (value) => value.length,
                sentenceSegmenter: segmenters.sentence,
            }),
        ).toBe(7);
    });

    it("ignores a sentence boundary past the content start", () => {
        const segmenter = {
            segment: () => [{ index: 50, segment: "x" }],
        } as unknown as Intl.Segmenter;
        expect(
            sentenceOverlapStart({
                text: "Alpha. Beta.",
                rangeStart: 0,
                contentStart: 7,
                contentEnd: 12,
                overlapTokens: 4,
                maxTokens: 8,
                countTokens: (value) => value.length,
                sentenceSegmenter: segmenter,
            }),
        ).toBe(7);
    });

    it("returns no spans for an empty range", () => {
        expect(
            splitTextToFit({
                text: "Hello.",
                start: 2,
                end: 2,
                maxTokens: 4,
                countTokens: (value) => value.length,
                segmenters,
                functionName: "chunkText",
                optionPrefix: "options",
            }),
        ).toEqual([]);
    });

    it("does not join spans that leave a gap", () => {
        expect(
            packTextSpans({
                text: "abcdef",
                spans: [
                    { start: 0, end: 2 },
                    { start: 4, end: 6 },
                ],
                maxTokens: 10,
                overlapTokens: 0,
                countTokens: (value) => value.length,
            }),
        ).toEqual([
            { start: 0, end: 2 },
            { start: 4, end: 6 },
        ]);
    });
});
