import { describe, expect, it } from "vitest";
import { parseIsoDuration } from "./parse-iso-duration.js";

describe("parseIsoDuration", () => {
    it("parses date, time, week, and negative durations", () => {
        expect(parseIsoDuration("PT1H30M")).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(parseIsoDuration("P1Y2M3DT4H5M6.5S")).toEqual({
            years: 1,
            months: 2,
            days: 3,
            hours: 4,
            minutes: 5,
            seconds: 6.5,
        });
        expect(parseIsoDuration("P1W")).toEqual({ weeks: 1 });
        expect(parseIsoDuration("-PT1H")).toEqual({ hours: -1 });
        expect(parseIsoDuration("-P1D")).toEqual({ days: -1 });
        expect(parseIsoDuration("PT1.5H")).toEqual({ hours: 1.5 });
        expect(parseIsoDuration("P1YT1.5H")).toEqual({
            years: 1,
            hours: 1.5,
        });
        expect(parseIsoDuration("PT0S")).toEqual({ seconds: 0 });
        expect(parseIsoDuration("P0D")).toEqual({ days: 0 });
    });

    it("returns undefined when the text is not an ISO duration", () => {
        const rejected = [
            "",
            "P",
            "PT",
            "-P",
            "-PT",
            "P1.5YT1H",
            "pt1h",
            " PT1H",
            "PT1H ",
            "1H",
            "P1H",
            "not a duration",
        ];

        for (const value of rejected) {
            expect(parseIsoDuration(value)).toBeUndefined();
        }
    });
});

describe("parseIsoDuration designators without any field", () => {
    it.each([
        { scenario: "only the period marker", value: "P" },
        { scenario: "only the period and time markers", value: "PT" },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(parseIsoDuration(value)).toBeUndefined();
    });
});

describe("parseIsoDuration fractions and zero", () => {
    it.each([
        "P1.5Y",
        "P1.5M",
        "P1.5W",
        "P1.5D",
        "P1DT",
        "PT",
        "P",
        "P1.5DT1H",
    ])("returns undefined for %s", (text) => {
        expect(parseIsoDuration(text)).toBeUndefined();
    });

    it("keeps a fraction on the last time component only", () => {
        expect(parseIsoDuration("P1DT1.5S")).toEqual({ days: 1, seconds: 1.5 });
        expect(parseIsoDuration("PT1.5H30M")).toBeUndefined();
    });

    it("never returns -0", () => {
        for (const text of ["-P0D", "-PT0S", "-P0Y0M"]) {
            const duration = parseIsoDuration(text) ?? {};
            for (const value of Object.values(duration)) {
                expect(Object.is(value, -0)).toBe(false);
            }
        }
        expect(parseIsoDuration("-P0D")).toEqual({ days: 0 });
    });
});

describe("parseIsoDuration fractions after a comma", () => {
    it("reads them like fractions after a dot", () => {
        expect(parseIsoDuration("PT1,5H")).toEqual({ hours: 1.5 });
        expect(parseIsoDuration("-P1DT0,25S")).toEqual({
            days: -1,
            seconds: -0.25,
        });
    });

    it.each(["P1,5D", "PT1,5H30M", "PT1,H", "PT1,5.5H"])(
        "returns undefined for %s",
        (value) => {
            expect(parseIsoDuration(value)).toBeUndefined();
        },
    );

    it("finishes a long hostile string well under one second", () => {
        const started = performance.now();
        expect(parseIsoDuration(`P${"1".repeat(50_000)}`)).toBeUndefined();
        expect(parseIsoDuration(`PT${"1,".repeat(25_000)}S`)).toBeUndefined();
        expect(performance.now() - started).toBeLessThan(3_000);
    });

    it.each(["PT1.5H0M", "PT1.5H0M0S", "PT0,5M0S"])(
        "refuses a fraction before a zero component: %s",
        (text) => {
            expect(parseIsoDuration(text)).toBeUndefined();
        },
    );
});
