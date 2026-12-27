import { describe, expect, it } from "vitest";
import { spellNumber } from "./spell-number.js";

describe("spellNumber", () => {
    it("writes English words in the style of the spec", () => {
        expect(spellNumber(123)).toBe("one hundred twenty-three");
        expect(spellNumber(-5)).toBe("minus five");
        expect(spellNumber(0)).toBe("zero");
        expect(spellNumber(21)).toBe("twenty-one");
        expect(spellNumber(20)).toBe("twenty");
        expect(spellNumber(1000)).toBe("one thousand");
        expect(spellNumber({ count: 1123, britishAnd: true })).toBe(
            "one thousand one hundred and twenty-three",
        );
        expect(spellNumber({ count: 123, britishAnd: true })).toBe(
            "one hundred and twenty-three",
        );
        expect(spellNumber({ count: 1001, britishAnd: true })).toBe(
            "one thousand and one",
        );
        expect(spellNumber(1_000_000_000_000n)).toBe("one trillion");
    });

    it("returns undefined when there is no whole-number spelling", () => {
        expect(spellNumber(1.234)).toBeUndefined();
        expect(spellNumber(1e-7)).toBeUndefined();
        expect(spellNumber({ count: 1.5, ordinal: true })).toBeUndefined();
        expect(spellNumber(Number.NaN)).toBeUndefined();
        expect(spellNumber(Number.MAX_SAFE_INTEGER + 1)).toBeUndefined();
        expect(spellNumber(10n ** 36n)).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ count: 7, britishAnd: false });
        expect(spellNumber(input)).toBe("seven");
        expect(input).toEqual({ count: 7, britishAnd: false });
    });
    it("puts British and only before the last 1 to 99", () => {
        expect(spellNumber({ count: 1_001_000, britishAnd: true })).toBe(
            "one million one thousand",
        );
        expect(spellNumber({ count: 1_020_000, britishAnd: true })).toBe(
            "one million twenty thousand",
        );
        expect(spellNumber({ count: 1001, britishAnd: true })).toBe(
            "one thousand and one",
        );
    });

    it.each([
        [1.5, "one point five"],
        [-0.05, "minus zero point zero five"],
        [12.34, "twelve point three four"],
        [-0, "zero"],
    ])("writes the decimals of %d", (count, expected) => {
        expect(spellNumber(count)).toBe(expected);
    });

    it.each([
        [0, "zeroth"],
        [1, "first"],
        [12, "twelfth"],
        [20, "twentieth"],
        [21, "twenty-first"],
        [100, "one hundredth"],
        [1_000_000, "one millionth"],
    ])("writes the ordinal of %d", (count, expected) => {
        expect(spellNumber({ count, ordinal: true })).toBe(expected);
    });

    it.each([
        [100_000, "one lakh"],
        [2_500_000, "twenty-five lakh"],
        [
            12_345_678,
            "one crore twenty-three lakh forty-five thousand six hundred seventy-eight",
        ],
        [1_000_000_000_000, "one lakh crore"],
    ])("groups %d by lakh and crore", (count, expected) => {
        expect(spellNumber({ count, system: "indian" })).toBe(expected);
    });
});
