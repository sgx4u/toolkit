import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
    durationToMilliseconds,
    formatISODuration,
    parseISODuration,
} from "../index.js";

describe("formatISODuration", () => {
    it("writes clock fields and a zero duration", () => {
        expect(formatISODuration({ hours: 1, minutes: 30 })).toBe("PT1H30M");
        expect(formatISODuration({})).toBe("PT0S");
    });

    it("writes a negative day, a week, a year, and fractional seconds", () => {
        expect(formatISODuration({ days: -1, hours: -2 })).toBe("-P1DT2H");
        expect(formatISODuration({ weeks: 1 })).toBe("P1W");
        expect(formatISODuration({ years: 1, months: 2, days: 29 })).toBe(
            "P1Y2M29D",
        );
        expect(formatISODuration({ seconds: 1, milliseconds: 250 })).toBe(
            "PT1.25S",
        );
    });

    it("returns undefined for a mixed-sign duration and a value that is not a duration", () => {
        expect(formatISODuration({ hours: 1, minutes: -1 })).toBeUndefined();
        expect(formatISODuration(null as never)).toBeUndefined();
    });
});

describe("formatISODuration numbers", () => {
    it("writes milliseconds without float noise", () => {
        expect(formatISODuration({ seconds: 1, milliseconds: 118 })).toBe(
            "PT1.118S",
        );
        expect(formatISODuration({ milliseconds: 1_500 })).toBe("PT1.5S");
        expect(formatISODuration({ seconds: 2, milliseconds: 5 })).toBe(
            "PT2.005S",
        );
        expect(formatISODuration({ seconds: -1, milliseconds: -118 })).toBe(
            "-PT1.118S",
        );
    });

    it("has no text for a field that needs an exponent", () => {
        expect(formatISODuration({ years: 1e21 })).toBeUndefined();
        expect(formatISODuration({ seconds: 1e21 })).toBeUndefined();
    });

    it("reads back to the same length", () => {
        fc.assert(
            fc.property(
                fc.record(
                    {
                        days: fc.integer({ min: 0, max: 1_000 }),
                        hours: fc.integer({ min: 0, max: 5_000 }),
                        minutes: fc.integer({ min: 0, max: 5_000 }),
                        seconds: fc.integer({ min: 0, max: 5_000 }),
                        milliseconds: fc.integer({ min: 0, max: 99_999 }),
                    },
                    { requiredKeys: [] },
                ),
                fc.boolean(),
                (fields, negative) => {
                    const duration = Object.fromEntries(
                        Object.entries(fields).map(([name, value]) => [
                            name,
                            negative ? -value : value,
                        ]),
                    );
                    const text = formatISODuration(duration);
                    const parsed = parseISODuration(text ?? "");

                    expect(text).toBeDefined();
                    expect(
                        durationToMilliseconds({ duration: parsed ?? {} }),
                    ).toBeCloseTo(
                        durationToMilliseconds({ duration }) as number,
                        6,
                    );
                },
            ),
            { seed: 20_261_212 },
        );
    });
});

describe("formatISODuration sub-millisecond fractions", () => {
    it.each([
        { duration: { milliseconds: 0.5 }, text: "PT0.0005S" },
        { duration: { seconds: 0.0000005 }, text: "PT0.0000005S" },
        { duration: { hours: 0.0000001 }, text: "PT0.0000001H" },
    ])("writes $text in plain digits", ({ duration, text }) => {
        expect(formatISODuration(duration)).toBe(text);
        expect(
            durationToMilliseconds({
                duration: parseISODuration(text) ?? {},
            }),
        ).toBeCloseTo(durationToMilliseconds({ duration }) as number, 9);
    });
});
