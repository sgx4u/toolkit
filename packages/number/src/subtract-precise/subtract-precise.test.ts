import { describe, expect, it } from "vitest";
import { subtractPrecise } from "./subtract-precise.js";

describe("subtractPrecise", () => {
    it.each([
        [0.3, 0.1, 0.2],
        [1, 0.9, 0.1],
        [-1.5, -0.5, -1],
        [0, 0, 0],
    ])("subtracts %s and %s", (first, second, difference) => {
        expect(subtractPrecise({ first, second })).toBe(difference);
    });

    it("has no answer for input that is not finite", () => {
        expect(
            subtractPrecise({ first: 1, second: Number.NaN }),
        ).toBeUndefined();
    });
});
