import { getCosineSimilarity } from "@sgx4u/search";
import { describe, expect, it } from "vitest";
import { dequantizeVector } from "../dequantize-vector/dequantize-vector.js";
import { randomVectors } from "../utils/random-vectors.util.js";
import { quantizeVector } from "./quantize-vector.js";

describe("quantizeVector", () => {
    it("scales the largest number to 127", () => {
        expect(quantizeVector([0.5, -1, 0])).toEqual({
            values: Int8Array.of(64, -127, 0),
            scale: 1 / 127,
        });
    });

    it("keeps a zero vector as zeros", () => {
        expect(quantizeVector([0, 0])).toEqual({
            values: Int8Array.of(0, 0),
            scale: 0,
        });
    });

    it("stays within half a step and keeps the cosine similarity", () => {
        const [first, second] = randomVectors(11, 2, 512) as [
            number[],
            number[],
        ];
        const stored = quantizeVector(first);
        dequantizeVector(stored).forEach((value, at) => {
            expect(Math.abs(value - first[at]!)).toBeLessThanOrEqual(
                stored.scale / 2 + 1e-12,
            );
        });
        expect(
            getCosineSimilarity({
                first: stored.values,
                second: quantizeVector(second).values,
            }),
        ).toBeCloseTo(getCosineSimilarity({ first, second })!, 2);
    });

    it("throws for a number that is not finite", () => {
        expect(() => quantizeVector([1, Number.NaN])).toThrow(RangeError);
        expect(() => quantizeVector([Number.POSITIVE_INFINITY])).toThrow(
            RangeError,
        );
    });
});
