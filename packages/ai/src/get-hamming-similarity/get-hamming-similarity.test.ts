import { describe, expect, it } from "vitest";
import { toBinaryVector } from "../to-binary-vector/to-binary-vector.js";
import { randomVectors } from "../utils/random-vectors.util.js";
import { getHammingSimilarity } from "./get-hamming-similarity.js";

describe("getHammingSimilarity", () => {
    it("gives the share of equal bits", () => {
        expect(
            getHammingSimilarity({ first: [0b11110000], second: [0b11000000] }),
        ).toBe(0.75);
        expect(getHammingSimilarity({ first: [], second: [] })).toBe(0);
    });

    it("matches a count of equal signs, with and without filling bits", () => {
        const [first, second] = randomVectors(12, 2, 43) as [
            number[],
            number[],
        ];
        const equal = first.filter(
            (value, at) => value > 0 === second[at]! > 0,
        ).length;
        const bytes = {
            first: toBinaryVector(first),
            second: toBinaryVector(second),
        };
        expect(getHammingSimilarity({ ...bytes, dimensions: 43 })).toBe(
            equal / 43,
        );
        expect(getHammingSimilarity(bytes)).toBe((equal + 5) / 48);
    });

    it("reads signed bytes", () => {
        expect(
            getHammingSimilarity({
                first: Int8Array.of(-1),
                second: Uint8Array.of(255),
            }),
        ).toBe(1);
    });

    it.each([
        [{ first: [1], second: [1, 2] }],
        [{ first: [1, 2], second: [1, 2], dimensions: 8 }],
        [{ first: [1], second: [1], dimensions: 9 }],
        [{ first: [1], second: [1], dimensions: 1.5 }],
        [{ first: [], second: [], dimensions: -1 }],
    ])("throws for %o", (options) => {
        expect(() => getHammingSimilarity(options)).toThrow(RangeError);
    });
});
