import { describe, expect, it } from "vitest";
import { isIssn } from "./is-issn.js";

describe("isIssn", () => {
    it("checks the checksum", () => {
        expect(isIssn("0378-5955")).toBe(true);
        expect(isIssn("0378-5954")).toBe(false);
        expect(isIssn("03785955")).toBe(true);
    });

    it.each([
        { value: "03178471", expected: true },
        { value: "0317-8471", expected: true },
        { value: "2434-561X", expected: true },
        { value: "2434-561x", expected: true },
        { value: "03-178471", expected: false },
        { value: "0317847", expected: false },
        { value: "", expected: false },
        { value: "0317 8471", expected: true },
        { value: "0317-847Y", expected: false },
        { value: "0317847Y", expected: false },
    ])("returns $expected for $value", ({ value, expected }) => {
        expect(isIssn(value)).toBe(expected);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isIssn(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isIssn("1 ".repeat(50_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
