import { describe, expect, it } from "vitest";
import * as randomTopic from "./topics/random.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "\uD800".repeat(hostileLength),
];

/** One hostile call for each export: caller text, or the widest range. */
const hostileCalls: Record<string, (text: string) => unknown> = {
    createSeededRandom: (text) => randomTopic.createSeededRandom(text)(),
    createUniqueRandomInteger: () =>
        randomTopic.createUniqueRandomInteger({
            lower: 0,
            upper: Number.MAX_SAFE_INTEGER - 1,
        })?.(),
    getSecureRandom: () => randomTopic.getSecureRandom(),
    randomGaussian: () =>
        randomTopic.randomGaussian({ standardDeviation: 1e308 }),
    randomInteger: () =>
        randomTopic.randomInteger({
            lower: 0,
            upper: Number.MAX_SAFE_INTEGER - 1,
        }),
    randomNumber: () =>
        randomTopic.randomNumber({ lower: 0, upper: Number.MAX_VALUE }),
};

const functionNames = Object.entries(randomTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it("has a hostile call for every export", () => {
        expect(Object.keys(hostileCalls).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s finishes in time", (name) => {
        for (const text of hostileTexts) {
            const started = performance.now();
            expect(() => hostileCalls[name]!(text)).not.toThrow();
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        }
    });
});
