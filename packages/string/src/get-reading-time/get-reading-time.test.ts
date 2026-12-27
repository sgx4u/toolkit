import { describe, expect, it } from "vitest";
import { getReadingTime } from "./get-reading-time.js";

describe("getReadingTime", () => {
    it("divides words by the rate", () => {
        expect(getReadingTime("one two")).toEqual({
            words: 2,
            minutes: 0.01,
        });
        expect(
            getReadingTime({ text: "one two", wordsPerMinute: 100 }),
        ).toEqual({ words: 2, minutes: 0.02 });
        expect(getReadingTime({ text: "a", wordsPerMinute: 0 })).toEqual({
            words: 1,
            minutes: 0.005,
        });
        expect(
            getReadingTime({ text: "a", wordsPerMinute: Number.NaN }),
        ).toEqual({ words: 1, minutes: 0.005 });
        expect(getReadingTime({ text: "a", locale: "en_US" })).toEqual({
            words: 1,
            minutes: 0.005,
        });
    });

    it.each([
        { input: "", expected: { words: 0, minutes: 0 } },
        { input: "👨‍👩‍👧", expected: { words: 0, minutes: 0 } },
        { input: "e\u0301", expected: { words: 1, minutes: 0.005 } },
        { input: "مرحبا", expected: { words: 1, minutes: 0.005 } },
        { input: "你好", expected: { words: 1, minutes: 0.005 } },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(getReadingTime(input)).toEqual(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "one two",
            wordsPerMinute: 200,
            locale: "en",
        });
        expect(getReadingTime(input)).toEqual({ words: 2, minutes: 0.01 });
        expect(input).toEqual({
            text: "one two",
            wordsPerMinute: 200,
            locale: "en",
        });
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(getReadingTime("word ".repeat(20_000)).words).toBe(20_000);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
