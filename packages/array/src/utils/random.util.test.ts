import { describe, expect, it, vi } from "vitest";
import { randomIndexBelow, resolveRandom } from "./random.util.js";

describe("resolveRandom", () => {
    it("returns Math.random when neither random nor seed is given", () => {
        expect(resolveRandom({})).toBe(Math.random);
    });

    it("returns the given random function", () => {
        const random = (): number => 0.5;

        expect(resolveRandom({ random })).toBe(random);
    });

    it("gives the same sequence for the same seed", () => {
        const first = resolveRandom({ seed: 1 });
        const second = resolveRandom({ seed: 1 });

        expect([first(), first(), first()]).toEqual([
            0.9588774354197085, 0.7360871355049312, 0.7969050179235637,
        ]);
        expect([second(), second(), second()]).toEqual([
            0.9588774354197085, 0.7360871355049312, 0.7969050179235637,
        ]);
    });

    it("gives different sequences for different seeds, fractions included", () => {
        const two = resolveRandom({ seed: 2 });
        const fraction = resolveRandom({ seed: 1.5 });

        expect(two()).toBe(0.9776655377354473);
        expect(fraction()).toBe(0.04359903559088707);
    });

    it("returns numbers in [0, 1)", () => {
        const random = resolveRandom({ seed: 7 });

        for (let call = 0; call < 1000; call += 1) {
            const value = random();
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThan(1);
        }
    });

    it("lets the seed win over random without calling it", () => {
        const random = vi.fn(() => 0.5);
        const seeded = resolveRandom({ random, seed: 1 });

        expect(seeded()).toBe(0.9588774354197085);
        expect(random).not.toHaveBeenCalled();
    });
});

describe("randomIndexBelow", () => {
    it("scales the random value to an index below the bound", () => {
        const index = (value: number): number =>
            randomIndexBelow({ random: () => value, upperExclusive: 4 });

        expect(index(0)).toBe(0);
        expect(index(0.25)).toBe(1);
        expect(index(0.999)).toBe(3);
    });
});
