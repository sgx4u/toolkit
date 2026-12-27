import { describe, expect, it, vi } from "vitest";
import { createSeededRandom } from "../create-seeded-random/create-seeded-random.js";
import { randomGaussian } from "./random-gaussian.js";

describe("randomGaussian", () => {
    it("centres on the mean", () => {
        const random = createSeededRandom("bell");
        const samples = Array.from(
            { length: 5000 },
            () =>
                randomGaussian({
                    mean: 10,
                    standardDeviation: 2,
                    random,
                }) as number,
        );
        const mean = samples.reduce((sum, n) => sum + n, 0) / samples.length;
        const near = samples.filter((n) => Math.abs(n - 10) < 2).length;

        expect(mean).toBeCloseTo(10, 0);
        expect(near / samples.length).toBeCloseTo(0.68, 1);
    });

    it("works with no arguments", () => {
        expect(Number.isFinite(randomGaussian())).toBe(true);
    });

    it("gives the mean for no spread", () => {
        expect(randomGaussian({ mean: 3, standardDeviation: 0 })).toBe(3);
    });

    it.each([
        { standardDeviation: -1 },
        { standardDeviation: Number.NaN },
        { mean: Infinity },
    ])("has no answer for %o", (input) => {
        expect(randomGaussian(input)).toBeUndefined();
    });

    it("uses Math.random by default", () => {
        const spy = vi.spyOn(Math, "random").mockReturnValue(0);
        expect(randomGaussian()).toBeCloseTo(0);
        spy.mockRestore();
    });

    it("has no answer for an endless spread", () => {
        expect(randomGaussian({ standardDeviation: Infinity })).toBeUndefined();
    });
});
