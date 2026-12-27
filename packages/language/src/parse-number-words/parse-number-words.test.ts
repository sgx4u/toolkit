import { describe, expect, it } from "vitest";
import { spellNumber } from "../spell-number/spell-number.js";
import { parseNumberWords } from "./parse-number-words.js";

describe("parseNumberWords", () => {
    it.each([
        ["zero", 0],
        ["minus zero", 0],
        ["minus three", -3],
        ["TWENTY ONE", 21],
        ["twenty-first", 21],
        ["thirtieth", 30],
        ["one hundred and twenty-three", 123],
        ["Twenty First", 21],
        ["hundred", 100],
        ["fifteen hundred", 1500],
        ["thousand", 1000],
        ["one thousandth", 1000],
        ["two lakh fifty thousand", 250_000],
        ["one lakh crore", 1_000_000_000_000],
        ["one crore twenty lakh five", 12_000_005],
        ["five hundred thousand", 500_000],
        ["one million two hundred thousand", 1_200_000],
        ["point five", 0.5],
        ["minus one point five", -1.5],
        ["a hundred", 100],
        ["An hundred and five", 105],
        ["a million", 1_000_000],
        ["a dozen", 12],
        ["dozen", 12],
        ["two dozen", 24],
        ["one hundred and five dozen", 1260],
        ["3 million", 3_000_000],
        ["2.5 lakh", 250_000],
        ["1.005 million", 1_005_000],
        ["1,200 crore", 12_000_000_000],
        ["5 thousand crore", 50_000_000_000],
        ["negative five", -5],
        ["negative 2 hundred", -200],
        ["five hundred.", 500],
        ["one point two five", 1.25],
        ["-2 million", -2_000_000],
        ["-2.5 lakh", -250_000],
        ["- 5 thousand", -5000],
        ["-five", -5],
        ["1,200,000 thousand", 1_200_000_000],
        ["12,34,567 crore", 12_345_670_000_000],
        ["one thousand million", 1_000_000_000],
        ["one thousand two hundred million", 1_200_000_000],
        ["one thousand two hundred crore", 12_000_000_000],
        ["one hundred thousand two million", 100_002_000_000],
        ["one million billion", 1e15],
    ])("reads %j", (text, expected) => {
        expect(parseNumberWords(text)).toBe(expected);
    });

    it.each([
        "",
        "  ",
        "and",
        "and five",
        "one and thousand",
        "one hundred and and five",
        "one hundred and thousand",
        "twenty and one",
        "one hundred and point five",
        "foo",
        "five apples",
        "one two",
        "twenty thirty",
        "twenty zero",
        "one hundred hundred",
        "one thousand two thousand",
        "one million thousand",
        "one million two million",
        "one million two billion",
        "two million five billion",
        "one lakh two million",
        "two million five crore",
        "one million two thousand billion",
        "twentieth one",
        "minus",
        "one point",
        "one point ten",
        "first point five",
        "a",
        "a five",
        "a thousandth",
        "a half",
        "3",
        "3 five",
        "3 million five",
        "2 thousand thousand",
        "1,2 million",
        "9 quadrillion million",
        "half a dozen",
        "dozen dozen",
        ".",
        "one decillion",
        "--five",
        "-minus five",
        "2,50 million",
        "1,23 million",
        "12,345,67 lakh",
        "first dozen",
        "twenty-first dozen",
    ])("gives undefined for %j", (text) => {
        expect(parseNumberWords(text)).toBeUndefined();
    });

    it.each([0, 7, 19, 40, 101, 999, 1001, 120_045, 9_876_543_210])(
        "reads back what spellNumber writes for %d",
        (count) => {
            for (const system of ["international", "indian"] as const) {
                for (const ordinal of [false, true]) {
                    const words = spellNumber({ count, system, ordinal });
                    expect(parseNumberWords(words!)).toBe(count);
                }
            }
        },
    );

    it.each([
        1e14,
        1e14 + 50_000_000,
        123_456_789_012_345,
        Number.MAX_SAFE_INTEGER,
        -Number.MAX_SAFE_INTEGER,
    ])("reads back %d in the Indian system", (count) => {
        const text = spellNumber({ count, system: "indian" })!;
        expect(parseNumberWords(text)).toBe(count);
    });

    it("reads a crore of crores and no larger repeat", () => {
        expect(parseNumberWords("one crore crore")).toBe(1e14);
        expect(parseNumberWords("one crore crore crore")).toBeUndefined();
        expect(parseNumberWords("one lakh two lakh")).toBeUndefined();
    });

    it("reads a comma after a scale and scales after decimals", () => {
        expect(parseNumberWords("one thousand, two hundred")).toBe(1200);
        expect(parseNumberWords("one point five million")).toBe(1_500_000);
        expect(parseNumberWords("minus point five lakh")).toBe(-50_000);
        expect(parseNumberWords("one, two")).toBeUndefined();
        expect(
            parseNumberWords("one thousand point five million"),
        ).toBeUndefined();
        expect(parseNumberWords("one point million")).toBeUndefined();
    });

    it("rejects a hundred with no count after a scale", () => {
        expect(parseNumberWords("two thousand hundred")).toBeUndefined();
        expect(parseNumberWords("one million hundred")).toBeUndefined();
        expect(parseNumberWords("hundred thousand")).toBe(100_000);
    });
});
