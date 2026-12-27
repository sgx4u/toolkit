import { describe, expect, it } from "vitest";
import { readNumericId, writeNumericId } from "./numeric-id.util.js";

describe("numeric id utilities", () => {
    it("is one-to-one over every number of a length", () => {
        for (const characters of [
            ["a", "b"],
            [..."abcdef"],
            [..."0123456789"],
        ]) {
            const size = characters.length ** 3;
            const texts = new Set<string>();
            for (let value = 0; value < size; value += 1) {
                const text = writeNumericId({
                    characters,
                    length: 3,
                    value: BigInt(value),
                });
                texts.add(text);
                expect(readNumericId({ characters, text })).toBe(BigInt(value));
            }

            expect(texts.size).toBe(size);
        }
    });
});
