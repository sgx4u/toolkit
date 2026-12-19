import { describe, expect, it } from "vitest";

import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { assertMaxTokens, readChunkOptions } from "./chunk-options.util.js";

describe("readChunkOptions", () => {
    it("fills in every default", () => {
        const resolved = readChunkOptions("chunkText", {});

        expect(resolved).toEqual({
            maxTokens: 800,
            overlapTokens: 120,
            countTokens: estimateTokenCount,
            locale: "en",
        });
        expect(resolved.countTokens).toBe(estimateTokenCount);
    });

    it("rounds the default overlap down to 15% of maxTokens", () => {
        expect(
            readChunkOptions("chunkText", { maxTokens: 800 }).overlapTokens,
        ).toBe(120);
        expect(
            readChunkOptions("chunkText", { maxTokens: 100 }).overlapTokens,
        ).toBe(15);
        expect(
            readChunkOptions("chunkText", { maxTokens: 7 }).overlapTokens,
        ).toBe(1);
        expect(
            readChunkOptions("chunkText", { maxTokens: 1 }).overlapTokens,
        ).toBe(0);
    });

    it("passes each option through", () => {
        const countTokens = (text: string): number => text.length;

        expect(
            readChunkOptions("chunkText", {
                maxTokens: 50,
                overlapTokens: 5,
                countTokens,
                locale: "ja",
            }),
        ).toEqual({
            maxTokens: 50,
            overlapTokens: 5,
            countTokens,
            locale: "ja",
        });
    });

    it("accepts an overlap of 0 and an overlap one below maxTokens", () => {
        expect(
            readChunkOptions("chunkText", { maxTokens: 10, overlapTokens: 0 })
                .overlapTokens,
        ).toBe(0);
        expect(
            readChunkOptions("chunkText", { maxTokens: 10, overlapTokens: 9 })
                .overlapTokens,
        ).toBe(9);
    });

    it("throws a RangeError for a maxTokens that is not a positive integer", () => {
        expect(() => readChunkOptions("chunkText", { maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkText: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() => readChunkOptions("chunkText", { maxTokens: -5 })).toThrow(
            new RangeError(
                "chunkText: maxTokens must be a positive integer, received -5",
            ),
        );
        expect(() => readChunkOptions("chunkText", { maxTokens: 2.5 })).toThrow(
            new RangeError(
                "chunkText: maxTokens must be a positive integer, received 2.5",
            ),
        );
    });

    it("throws a RangeError for an overlapTokens outside 0 to maxTokens - 1", () => {
        const expectedMessage = (value: number): string =>
            `chunkText: overlapTokens must be a non-negative integer below maxTokens, received ${value}`;

        for (const overlapTokens of [-1, 1.5, 10, 11]) {
            expect(() =>
                readChunkOptions("chunkText", { maxTokens: 10, overlapTokens }),
            ).toThrow(new RangeError(expectedMessage(overlapTokens)));
        }
    });

    it("names the calling function in the message", () => {
        expect(() => readChunkOptions("splitText", { maxTokens: 0 })).toThrow(
            RangeError,
        );
        expect(() => readChunkOptions("splitText", { maxTokens: 0 })).toThrow(
            /^splitText: /,
        );
    });

    it("checks the default overlap against a maxTokens it cannot fit", () => {
        expect(() =>
            readChunkOptions("chunkText", { maxTokens: 10, overlapTokens: 10 }),
        ).toThrow(RangeError);
    });
});

describe("assertMaxTokens", () => {
    it("accepts a positive integer", () => {
        expect(() => assertMaxTokens("chunkText", 1)).not.toThrow();
        expect(() => assertMaxTokens("chunkText", 800)).not.toThrow();
    });

    it("throws a RangeError for 0, a negative and a fraction", () => {
        for (const value of [0, -1, 0.5, Number.NaN]) {
            expect(() =>
                assertMaxTokens("truncateMarkdownToTokens", value),
            ).toThrow(
                new RangeError(
                    `truncateMarkdownToTokens: maxTokens must be a positive integer, received ${value}`,
                ),
            );
        }
    });
});
