import { describe, expect, it } from "vitest";
import { getOrdinal } from "./get-ordinal.js";

describe("getOrdinal", () => {
    it("uses English suffixes", () => {
        expect(getOrdinal(1)).toBe("1st");
        expect(getOrdinal(2)).toBe("2nd");
        expect(getOrdinal(3)).toBe("3rd");
        expect(getOrdinal(4)).toBe("4th");
        expect(getOrdinal(11)).toBe("11th");
        expect(getOrdinal(12)).toBe("12th");
        expect(getOrdinal(13)).toBe("13th");
        expect(getOrdinal(21)).toBe("21st");
        expect(getOrdinal({ count: 22 })).toBe("22nd");
        expect(getOrdinal(23)).toBe("23rd");
        expect(getOrdinal(111)).toBe("111th");
        expect(getOrdinal(-3)).toBe("-3rd");
        expect(getOrdinal(0)).toBe("0th");
    });

    it("cuts a fraction, and has no answer for a non-finite count", () => {
        expect(getOrdinal(1.5)).toBe("1st");
        expect(getOrdinal(2.9)).toBe("2nd");
        expect(getOrdinal(-1.2)).toBe("-1st");
        expect(getOrdinal(Number.NaN)).toBeUndefined();
        expect(getOrdinal(Number.POSITIVE_INFINITY)).toBeUndefined();
        expect(getOrdinal({ count: Number.NEGATIVE_INFINITY })).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ count: 21 });
        expect(getOrdinal(input)).toBe("21st");
        expect(input).toEqual({ count: 21 });
    });

    it("has no answer for a number written with an exponent", () => {
        expect(getOrdinal(1e21)).toBeUndefined();
        expect(getOrdinal(-1e21)).toBeUndefined();
        expect(getOrdinal(1e20)).toBe("100000000000000000000th");
    });
});
