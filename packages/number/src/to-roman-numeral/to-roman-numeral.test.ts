import { describe, expect, it } from "vitest";
import { fromRomanNumeral } from "../from-roman-numeral/from-roman-numeral.js";
import { toRomanNumeral } from "./to-roman-numeral.js";

describe("toRomanNumeral", () => {
    it("writes standard uppercase numerals", () => {
        expect(toRomanNumeral(4)).toBe("IV");
        expect(toRomanNumeral(1994)).toBe("MCMXCIV");
        expect(toRomanNumeral(9)).toBe("IX");
        expect(toRomanNumeral(0)).toBeUndefined();
        expect(toRomanNumeral(4000)).toBeUndefined();
        expect(toRomanNumeral(1.5)).toBeUndefined();
    });

    it("round-trips the whole range with fromRomanNumeral", () => {
        for (let value = 1; value <= 3999; value += 1) {
            const written = toRomanNumeral(value)!;
            expect(fromRomanNumeral(written)).toBe(value);
            expect(fromRomanNumeral(written.toLowerCase())).toBe(value);
        }
    });
});
