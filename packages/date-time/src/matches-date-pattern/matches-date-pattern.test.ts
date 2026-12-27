import { describe, expect, it, vi } from "vitest";
import { matchesDatePattern } from "./matches-date-pattern.js";

describe("matchesDatePattern", () => {
    it("accepts a real calendar date and rejects an impossible one", () => {
        expect(
            matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "26/11/2026", pattern: "dd/MM/yyyy" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "2024-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            matchesDatePattern({ value: "2026-02-30", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "11/26/2026", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
        expect(
            matchesDatePattern({ value: "2023-02-29", pattern: "yyyy-MM-dd" }),
        ).toBe(false);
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
                value: "26 novembre 2026",
                pattern: "d MMMM yyyy",
                locale: "fr-FR",
            }),
        ).toBe(true);
    });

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

    it("returns false for an unusable pattern, locale, or long pattern", () => {
        expect(matchesDatePattern({ value: "2026", pattern: "QQQQQ" })).toBe(
            false,
        );
        expect(
            matchesDatePattern({
                value: "x",
                pattern: "yyyy",
                locale: "not a tag",
            }),
        ).toBe(false);
        expect(
            matchesDatePattern({
                value: "1x".repeat(1000),
                pattern: "d'x'".repeat(1000),
            }),
        ).toBe(false);
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(
            matchesDatePattern({
                value: "a".repeat(50_000),
                pattern: "yyyy-MM-dd",
            }),
        ).toBe(false);
        expect(Date.now() - started).toBeLessThan(3_000);
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            value: "2026-11-26",
            pattern: "yyyy-MM-dd",
        });
        expect(matchesDatePattern(input)).toBe(true);
        expect(input).toEqual({
            value: "2026-11-26",
            pattern: "yyyy-MM-dd",
        });
    });

    it.each([
        ["Thursday, November 26", "EEEE, MMMM d", true],
        ["Friday, November 26", "EEEE, MMMM d", true],
        ["Monday, February 29", "EEEE, MMMM d", true],
        ["Monday, February 30", "EEEE, MMMM d", false],
        ["Monday", "EEEE", true],
        ["Someday", "EEEE", false],
        ["Thursday, November 26, 2026", "EEEE, MMMM d, yyyy", true],
        ["Friday, November 26, 2026", "EEEE, MMMM d, yyyy", false],
    ])("checks a weekday only against a written year: %s", (...row) => {
        const [value, pattern, expected] = row;

        expect(matchesDatePattern({ value, pattern, locale: "en-US" })).toBe(
            expected,
        );
    });
});
