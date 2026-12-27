import { describe, expect, it } from "vitest";
import { divideRounded, readRatio, requireRatio } from "./decimal.util.js";

describe("readRatio", () => {
    it("reads numbers and plain decimals as exact fractions", () => {
        expect(readRatio("-12.50")).toEqual({
            numerator: -1250n,
            denominator: 100n,
        });
        expect(readRatio(1.5e-7)).toEqual({
            numerator: 15n,
            denominator: 10n ** 8n,
        });
        expect(readRatio(1e21)).toEqual({
            numerator: 10n ** 21n,
            denominator: 1n,
        });
    });

    it("reads text of at most 100 characters", () => {
        expect(readRatio("0".repeat(99) + "5")?.numerator).toBe(5n);
        expect(readRatio("0".repeat(100) + "5")).toBeUndefined();
    });

    it("has no fraction for anything else", () => {
        for (const value of ["", ".", "1e+3", "0x1", " 1", Number.NaN]) {
            expect(readRatio(value)).toBeUndefined();
        }
        expect(() => requireRatio(-1, "f", "x")).toThrow("f: x must be");
    });
});

describe("divideRounded", () => {
    it("rounds by the exact quotient, past what a number holds", () => {
        const half = 10n ** 30n + 5n;

        expect(divideRounded(half, 10n, "halfExpand")).toBe(10n ** 29n + 1n);
        expect(divideRounded(half, 10n, "halfEven")).toBe(10n ** 29n);
        expect(divideRounded(-half - 1n, 10n, "trunc")).toBe(-(10n ** 29n));
    });
});
