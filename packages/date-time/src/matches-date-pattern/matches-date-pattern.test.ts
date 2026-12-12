import { describe, expect, it, vi } from "vitest";
import { matchesDatePattern } from "../index.js";

describe("matchesDatePattern", () => {
    it("accepts a real calendar date and rejects an impossible one", () => {
        expect(
            matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "2024-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "2023-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "1900-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "2024-02-30", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "2024-04-31", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "2026-01-31", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "2026-04-30", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "0000-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "0000-02-30", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "9999-12-31", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "9999-13-01", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(matchesDatePattern({ value: "", pattern: "yyyy-MM-dd" })).toBe(
            false,
        );
        expect(
            matchesDatePattern({ value: "2026-11-26 ", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(matchesDatePattern({ value: "2026", pattern: "yyyy" })).toBe(
            true,
        );
    });

    it("matches a localized month name", () => {
        expect(
            matchesDatePattern({
                value: "November 26, 2026",
                pattern: "MMMM d, yyyy",
                locale: "en-US",
            }),
        ).toBe(true);
        expect(
            matchesDatePattern({
                value: "February 29, 2024",
                pattern: "MMMM d, yyyy",
                locale: "en-US",
            }),
        ).toBe(true);
        expect(
            matchesDatePattern({
                value: "February 29, 2023",
                pattern: "MMMM d, yyyy",
                locale: "en-US",
            }),
        ).toBe(false);
        expect(
            matchesDatePattern({
                value: "26 novembre 2026",
                pattern: "d MMMM yyyy",
                locale: "fr-FR",
            }),
        ).toBe(true);
    });

    it("throws when an argument is not a string or the pattern is unknown", () => {
        expect(() =>
            matchesDatePattern({
                value: 20261126 as unknown as string,
                pattern: "yyyy-MM-dd",
            }),
        ).toThrow(TypeError);
        expect(() =>
            matchesDatePattern({
                value: "2026-11-26",
                pattern: null as unknown as string,
            }),
        ).toThrow(TypeError);
        expect(() =>
            matchesDatePattern({ value: "2026", pattern: "QQQQQ" }),
        ).toThrow(RangeError);
    });
});

describe("matchesDatePattern options and the clock", () => {
    it("accepts a leap day without a year whatever the current year", () => {
        vi.useFakeTimers();
        try {
            for (const now of [
                "2025-03-01T00:00:00Z",
                "2028-03-01T00:00:00Z",
            ]) {
                vi.setSystemTime(new Date(now));
                expect(
                    matchesDatePattern({ value: "02-29", pattern: "MM-dd" }),
                ).toBe(true);
                expect(
                    matchesDatePattern({ value: "02-30", pattern: "MM-dd" }),
                ).toBe(false);
            }
        } finally {
            vi.useRealTimers();
        }
    });

    it("names matchesDatePattern in an error", () => {
        expect(() =>
            matchesDatePattern({ value: "x", pattern: "QQQ" }),
        ).toThrow(
            'matchesDatePattern: expected "pattern" to be a pattern of readable tokens ("QQQ" is not), but received "QQQ".',
        );
        expect(() =>
            matchesDatePattern({
                value: "x",
                pattern: "yyyy",
                locale: "not a tag",
            }),
        ).toThrow('matchesDatePattern: expected "locale"');
        expect(() =>
            matchesDatePattern({ value: 1 as never, pattern: "yyyy" }),
        ).toThrow('matchesDatePattern: expected "value"');
    });
});
