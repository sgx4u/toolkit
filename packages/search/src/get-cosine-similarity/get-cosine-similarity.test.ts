import { describe, expect, it } from "vitest";
import { getCosineSimilarity } from "./get-cosine-similarity.js";

describe("getCosineSimilarity", () => {
    it("returns 1, 0 and -1 for parallel, orthogonal and opposite vectors", () => {
        expect(
            getCosineSimilarity({ first: [1, 0], second: [1, 0] }),
        ).toBeCloseTo(1, 12);
        expect(
            getCosineSimilarity({ first: [1, 0], second: [0, 1] }),
        ).toBeCloseTo(0, 12);
        expect(
            getCosineSimilarity({ first: [1, 0], second: [-1, 0] }),
        ).toBeCloseTo(-1, 12);
        expect(
            getCosineSimilarity({ first: [1, 2, 3], second: [2, 4, 6] }),
        ).toBeCloseTo(1, 12);
    });

    it("accepts typed arrays", () => {
        expect(
            getCosineSimilarity({
                first: new Float32Array([1, 0, 0]),
                second: new Float32Array([1, 0, 0]),
            }),
        ).toBeCloseTo(1, 6);
    });

    it("returns undefined for an empty vector or different lengths", () => {
        expect(getCosineSimilarity({ first: [], second: [] })).toBeUndefined();
        expect(
            getCosineSimilarity({ first: [1, 2], second: [] }),
        ).toBeUndefined();
        expect(
            getCosineSimilarity({ first: [1, 2], second: [1] }),
        ).toBeUndefined();
        expect(
            getCosineSimilarity({ first: [1], second: [1, 2] }),
        ).toBeUndefined();
    });

    it("returns undefined when either vector is all zeros", () => {
        expect(
            getCosineSimilarity({ first: [0, 0], second: [1, 2] }),
        ).toBeUndefined();
        expect(
            getCosineSimilarity({ first: [1, 2], second: [0, 0] }),
        ).toBeUndefined();
    });

    it("returns undefined for a NaN or infinite component", () => {
        for (const component of [Number.NaN, Infinity, -Infinity]) {
            expect(
                getCosineSimilarity({
                    first: [component, 1],
                    second: [1, 1],
                }),
            ).toBeUndefined();
            expect(
                getCosineSimilarity({ first: [1], second: [component] }),
            ).toBeUndefined();
        }
    });

    it("measures large and small components", () => {
        for (const scale of [1e-76, 1e-20, 1e20, 1e76]) {
            expect(
                getCosineSimilarity({
                    first: [scale, scale],
                    second: [scale, 0],
                }),
            ).toBeCloseTo(Math.SQRT1_2, 12);
        }
    });

    it("returns undefined for components too large or too small to multiply", () => {
        for (const second of [
            [1, 1],
            [1e200, 0],
        ]) {
            expect(
                getCosineSimilarity({ first: [1e200, 0], second }),
            ).toBeUndefined();
        }
        for (const scale of [1e-78, 1e-81, 1e-90]) {
            expect(
                getCosineSimilarity({
                    first: [scale, scale],
                    second: [scale, scale],
                }),
            ).toBeUndefined();
        }
    });

    it("clamps a rounded result into -1 through 1", () => {
        const similarity = getCosineSimilarity({
            first: [1, 1, 1],
            second: [1, 1, 1],
        }) as number;

        expect(similarity).toBeGreaterThanOrEqual(-1);
        expect(similarity).toBeLessThanOrEqual(1);
        expect(similarity).toBeCloseTo(1, 12);
    });

    it("matches a scaled two-pass formula", () => {
        const first = [0.2, -0.5, 0.8, 0.1];
        const second = [0.1, -0.4, 0.7, 0.3];
        let dot = 0;
        let firstNorm = 0;
        let secondNorm = 0;
        for (let index = 0; index < first.length; index += 1) {
            const left = first[index] as number;
            const right = second[index] as number;
            dot += left * right;
            firstNorm += left * left;
            secondNorm += right * right;
        }

        expect(getCosineSimilarity({ first, second })).toBeCloseTo(
            dot / Math.sqrt(firstNorm * secondNorm),
            12,
        );
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2, 3];
        const second = [3, 2, 1];

        getCosineSimilarity({ first, second });

        expect(first).toEqual([1, 2, 3]);
        expect(second).toEqual([3, 2, 1]);
    });
});
