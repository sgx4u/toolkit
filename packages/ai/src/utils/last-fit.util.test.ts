import { describe, expect, it } from "vitest";
import { findLastFit } from "./last-fit.util.js";

describe("findLastFit", () => {
    it("finds every last fit up to the limit", () => {
        for (let last = 0; last <= 40; last += 1) {
            expect(findLastFit(0, 40, (candidate) => candidate <= last)).toBe(
                last,
            );
        }
    });

    it("counts from the start it is given and stops at the limit", () => {
        expect(findLastFit(5, 9, () => true)).toBe(9);
        expect(findLastFit(5, 9, () => false)).toBe(5);
        expect(findLastFit(5, 5, () => true)).toBe(5);
    });

    it("tries few candidates in a long input", () => {
        let tries = 0;
        findLastFit(0, 1_000_000, (candidate) => {
            tries += 1;

            return candidate <= 700_000;
        });

        expect(tries).toBeLessThan(45);
    });
});
