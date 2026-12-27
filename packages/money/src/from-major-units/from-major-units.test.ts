import { describe, expect, it } from "vitest";
import { fromMajorUnits } from "./from-major-units.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("fromMajorUnits", () => {
    it("reads the decimal exactly, by the digits of the currency", () => {
        expect(fromMajorUnits({ value: "19.99", currency: "usd" })).toEqual(
            usd(1999),
        );
        expect(fromMajorUnits({ value: -0.1, currency: "USD" })).toEqual(
            usd(-10),
        );
        expect(fromMajorUnits({ value: "12.340", currency: "USD" })).toEqual(
            usd(1234),
        );
        expect(
            fromMajorUnits({ value: "12.34", currency: "HUF" }).amount,
        ).toEqual(1234);
        expect(
            fromMajorUnits({ value: "1.234", currency: "IQD" }).amount,
        ).toEqual(1234);
        expect(fromMajorUnits({ value: ".5", currency: "USD" })).toEqual(
            usd(50),
        );
    });

    it("never rounds and refuses text that is not a decimal", () => {
        expect(() =>
            fromMajorUnits({ value: 0.1 + 0.2, currency: "USD" }),
        ).toThrow("value must be a decimal with at most 2 decimal places");
        expect(() => fromMajorUnits({ value: "1.5", currency: "JPY" })).toThrow(
            "at most 0 decimal places",
        );
        for (const value of [
            "",
            ".",
            "1,5",
            "1e3",
            "abc",
            "1".repeat(200),
            Number.NaN,
            Infinity,
        ]) {
            expect(() => fromMajorUnits({ value, currency: "USD" })).toThrow(
                RangeError,
            );
        }
        expect(() =>
            fromMajorUnits({ value: "90071992547409.92", currency: "USD" }),
        ).toThrow("safe integer");
    });
});
