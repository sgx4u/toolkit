import { describe, expect, it } from "vitest";
import { toPaise } from "./to-paise.util.js";

describe("toPaise", () => {
    it.each([
        [40, 4000],
        [1.005, 101],
        [-1.005, -101],
        [0.004, 0],
        [-0.004, 0],
    ])("turns %j rupees into %j paise", (rupees, paise) => {
        expect(toPaise(rupees)).toBe(paise);
    });

    it("keeps a number that is not finite", () => {
        expect(toPaise(Number.NaN)).toBeNaN();
        expect(toPaise(Number.POSITIVE_INFINITY)).toBe(
            Number.POSITIVE_INFINITY,
        );
    });
});
