import { describe, expect, it } from "vitest";
import { addPrecise } from "./add-precise.js";

describe("addPrecise", () => {
    it.each([
        [0.1, 0.2, 0.3],
        [1.005, 2, 3.005],
        [-1.1, 1.1, 0],
        [1e21, 1e21, 2e21],
        [1e-7, 2e-7, 3e-7],
    ])("adds %s and %s", (first, second, sum) => {
        expect(addPrecise({ first, second })).toBe(sum);
    });

    it("has no answer for input that is not finite", () => {
        expect(addPrecise({ first: Number.NaN, second: 1 })).toBeUndefined();
        expect(addPrecise({ first: 1, second: Infinity })).toBeUndefined();
        expect(addPrecise({ first: 1e308, second: 1e308 })).toBeUndefined();
    });
});
