import { describe, expect, it } from "vitest";
import { parseNumber } from "./parse-number.js";

describe("parseNumber", () => {
    it.each([
        ["1.5", 1.5],
        [" -2.5 ", -2.5],
        ["+4", 4],
        [".5", 0.5],
        ["5.", 5],
        ["1e-3", 0.001],
    ])("reads %j", (text, value) => {
        expect(parseNumber(text)).toBe(value);
    });

    it.each([
        "",
        "  ",
        "12px",
        "1,000",
        "0x1f",
        "NaN",
        "Infinity",
        "1e999",
        "--1",
        ".",
    ])("refuses %j", (text) => {
        expect(parseNumber(text)).toBeUndefined();
    });

    it("can ask for a whole number", () => {
        expect(parseNumber({ text: "42", integer: true })).toBe(42);
        expect(parseNumber({ text: "1.5", integer: true })).toBeUndefined();
    });
});
