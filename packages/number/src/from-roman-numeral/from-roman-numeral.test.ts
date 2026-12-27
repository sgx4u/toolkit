import { describe, expect, it } from "vitest";
import { fromRomanNumeral } from "./from-roman-numeral.js";

describe("fromRomanNumeral", () => {
    it("reads standard form in any letter case", () => {
        expect(fromRomanNumeral("IV")).toBe(4);
        expect(fromRomanNumeral("mcmxciv")).toBe(1994);
        expect(fromRomanNumeral("IIII")).toBeUndefined();
        expect(fromRomanNumeral("IC")).toBeUndefined();
        expect(fromRomanNumeral("IXI")).toBeUndefined();
        expect(fromRomanNumeral("ABC")).toBeUndefined();
        expect(fromRomanNumeral("")).toBeUndefined();
        // The Turkish dotless `ı` is not an `I`, though it upper-cases to one.
        expect(fromRomanNumeral("\u0131")).toBeUndefined();
        expect(fromRomanNumeral("x\u0131v")).toBeUndefined();
        expect(fromRomanNumeral("MMMM")).toBeUndefined();
    });
});
