import { describe, expect, it } from "vitest";
import { createVectorIndex, decodeVector } from "./index.js";

/**
 * `decodeVector` and `fromJson` of an index read text from outside. A text
 * that is not what they read gives no value and no error, in time that grows
 * with its length.
 */
const timeLimitMs = 2000;
const hostileLength = 200_000;

const hostileTexts = [
    "A".repeat(hostileLength + 1),
    "=".repeat(hostileLength),
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    `{"version":1,"items":[${"[],".repeat(20_000)}[]]}`,
    `{"version":1,"items":[["__proto__","${" ".repeat(hostileLength)}@"]]}`,
    '{"__proto__":{"version":1,"items":[]}}',
];

describe("hostile input", () => {
    it.each(hostileTexts.map((text) => [text.slice(0, 40), text]))(
        "reads nothing from %s",
        (_start, text) => {
            const started = performance.now();
            const index = createVectorIndex();
            expect(index.fromJson(text)).toBe(false);
            expect(() => decodeVector(text)).not.toThrow();
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
    );
});
