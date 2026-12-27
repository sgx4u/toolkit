import { describe, expect, it } from "vitest";
import { isTrackingNumber } from "./is-tracking-number.js";

describe("isTrackingNumber", () => {
    it("matches every documented example", () => {
        expect(isTrackingNumber("1Z5R89390357567127")).toBe(true);
        expect(isTrackingNumber("986578788855")).toBe(true);
        expect(isTrackingNumber({ text: "986578788855", carrier: "ups" })).toBe(
            false,
        );
        expect(isTrackingNumber("Hello")).toBe(false);
    });

    it("accepts a number of any known carrier when carrier is omitted", () => {
        expect(isTrackingNumber("3318810025")).toBe(true);
        expect(isTrackingNumber("RB123456785US")).toBe(true);
        expect(isTrackingNumber("9505511069605048600624")).toBe(true);
        expect(isTrackingNumber("0307 1790 0005 2348 3741")).toBe(true);
        expect(isTrackingNumber("7196 9010 7560 0307 7385")).toBe(true);
        expect(
            isTrackingNumber({
                text: "7196 9010 7560 0307 7385",
                carrier: "usps",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "0307 1790 0005 2348 3742",
                carrier: "usps",
            }),
        ).toBe(false);
        expect(isTrackingNumber("041441760228964")).toBe(true);
        expect(isTrackingNumber("")).toBe(false);
        expect(isTrackingNumber("1Z1111111111111111")).toBe(false);
    });

    it("checks only the named carrier", () => {
        expect(
            isTrackingNumber({
                text: "1Z5R89390357567127",
                carrier: "ups",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "1Z5R89390357567127",
                carrier: "UPS",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "9261292700768711948021",
                carrier: "usps",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "9261292700768711948021",
                carrier: "fedex",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "92111234567890000002",
                carrier: "fedex",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "92111234567890000002",
                carrier: "usps",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "3318810025",
                carrier: "dhl",
            }),
        ).toBe(true);
        expect(
            isTrackingNumber({
                text: "3318810025",
                carrier: "usps",
            }),
        ).toBe(false);
        expect(
            isTrackingNumber({
                text: "986578788855",
                carrier: "amazon",
            }),
        ).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isTrackingNumber(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isTrackingNumber("9".repeat(100_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
