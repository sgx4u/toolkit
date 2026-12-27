import { describe, expect, it } from "vitest";
import { toMajorUnits } from "./to-major-units.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("toMajorUnits", () => {
    it("writes the exact decimal", () => {
        expect(toMajorUnits(usd(1234))).toEqual("12.34");
        expect(toMajorUnits(usd(-5))).toEqual("-0.05");
        expect(toMajorUnits(usd(0))).toEqual("0.00");
        expect(toMajorUnits({ amount: 7, currency: "JPY" })).toEqual("7");
        expect(toMajorUnits({ amount: 1, currency: "CLF" })).toEqual("0.0001");
        expect(toMajorUnits(usd(Number.MAX_SAFE_INTEGER))).toEqual(
            "90071992547409.91",
        );
    });

    it("refuses what is not money", () => {
        expect(() => toMajorUnits(usd(Number.NaN))).toThrow(
            "toMajorUnits: money.amount",
        );
        expect(() => toMajorUnits({ amount: 1, currency: "usd" })).toThrow(
            "money.currency must be three capital letters",
        );
    });
});
