import { describe, expect, it } from "vitest";
import { getEuclideanDistance } from "./get-euclidean-distance.js";

describe("getEuclideanDistance", () => {
    it("measures the straight line", () => {
        expect(getEuclideanDistance({ first: [0, 0], second: [3, 4] })).toBe(5);
        expect(getEuclideanDistance({ first: [1, 1], second: [1, 1] })).toBe(0);
        expect(getEuclideanDistance({ first: [1e200], second: [-1e200] })).toBe(
            2e200,
        );
    });

    it("throws for different lengths", () => {
        expect(() => getEuclideanDistance({ first: [1], second: [] })).toThrow(
            RangeError,
        );
    });
});
