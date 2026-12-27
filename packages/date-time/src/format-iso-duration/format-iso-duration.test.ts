import { describe, expect, it } from "vitest";
import { durationToMilliseconds } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import { parseIsoDuration } from "../parse-iso-duration/parse-iso-duration.js";
import { formatIsoDuration } from "./format-iso-duration.js";

describe("formatIsoDuration", () => {
    it("writes clock fields and a zero duration", () => {
        expect(formatIsoDuration({ hours: 1, minutes: 30 })).toBe("PT1H30M");
        expect(formatIsoDuration({})).toBe("PT0S");
    });

    it("writes a negative day, a week, a year, and fractional seconds", () => {
        expect(formatIsoDuration({ days: -1, hours: -2 })).toBe("-P1DT2H");
        expect(formatIsoDuration({ weeks: 1 })).toBe("P1W");
        expect(formatIsoDuration({ years: 1, months: 2, days: 29 })).toBe(
            "P1Y2M29D",
        );
        expect(formatIsoDuration({ seconds: 1, milliseconds: 250 })).toBe(
            "PT1.25S",
        );
    });

    it("returns undefined for a mixed-sign duration and a value that is not a duration", () => {
        expect(formatIsoDuration({ hours: 1, minutes: -1 })).toBeUndefined();
        expect(formatIsoDuration({ hours: Number.NaN })).toBeUndefined();
    });
});

describe("formatIsoDuration numbers", () => {
    it("writes milliseconds without float noise", () => {
        expect(formatIsoDuration({ seconds: 1, milliseconds: 118 })).toBe(
            "PT1.118S",
        );
        expect(formatIsoDuration({ milliseconds: 1_500 })).toBe("PT1.5S");
        expect(formatIsoDuration({ seconds: 2, milliseconds: 5 })).toBe(
            "PT2.005S",
        );
        expect(formatIsoDuration({ seconds: -1, milliseconds: -118 })).toBe(
            "-PT1.118S",
        );
    });

    it("has no text for a field that needs an exponent", () => {
        expect(formatIsoDuration({ years: 1e21 })).toBeUndefined();
        expect(formatIsoDuration({ seconds: 1e21 })).toBeUndefined();
    });

    it("reads back to the same length for a grid of durations", () => {
        const cases = [
            { days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0 },
            { days: 1, hours: 2, minutes: 3, seconds: 4, milliseconds: 5 },
            {
                days: 10,
                hours: 25,
                minutes: 61,
                seconds: 61,
                milliseconds: 1500,
            },
            { hours: 1, minutes: 30 },
            { seconds: 1, milliseconds: 250 },
            { milliseconds: 1 },
        ];

        for (const fields of cases) {
            for (const negative of [false, true]) {
                const duration = Object.fromEntries(
                    Object.entries(fields).map(([name, value]) => [
                        name,
                        negative ? -value : value,
                    ]),
                );
                const text = formatIsoDuration(duration);
                const parsed = parseIsoDuration(text ?? "");

                expect(text).toBeDefined();
                expect(
                    durationToMilliseconds({ duration: parsed ?? {} }),
                ).toBeCloseTo(
                    durationToMilliseconds({ duration }) as number,
                    6,
                );
            }
        }
    });
});

describe("formatIsoDuration sub-millisecond fractions", () => {
    it.each([
        { duration: { milliseconds: 0.5 }, text: "PT0.0005S" },
        { duration: { seconds: 0.0000005 }, text: "PT0.0000005S" },
        { duration: { hours: 0.0000001 }, text: "PT0.0000001H" },
    ])("writes $text in plain digits", ({ duration, text }) => {
        expect(formatIsoDuration(duration)).toBe(text);
        expect(
            durationToMilliseconds({
                duration: parseIsoDuration(text) ?? {},
            }),
        ).toBeCloseTo(durationToMilliseconds({ duration }) as number, 9);
    });

    it("does not change a frozen duration", () => {
        const duration = Object.freeze({ hours: 1, minutes: 30 });

        expect(formatIsoDuration(duration)).toBe("PT1H30M");
        expect(duration).toEqual({ hours: 1, minutes: 30 });
    });
});
