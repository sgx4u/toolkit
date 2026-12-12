import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
    formatDate,
    formatHttpDate,
    formatIsoDate,
    formatIsoDateTime,
    formatRfc2822Date,
    formatUtcOffset,
    parseDateWithPattern,
    parseHttpDate,
    parseIsoDate,
    parseIsoDateTime,
    parseRfc2822Date,
    parseUtcOffset,
} from "../index.js";

fc.configureGlobal({ seed: 20_261_212 });

const zones = [
    "UTC",
    "Asia/Kolkata",
    "America/New_York",
    "Europe/London",
    "Europe/Amsterdam",
    "America/Santiago",
    "Australia/Lord_Howe",
    "Pacific/Chatham",
    "+05:21",
    "-08:00",
];
const zone = fc.constantFrom(...zones);
// Two days inside years 0 and 9999, so the year written in any zone is one the format has.
const firstInstant = new Date(Date.UTC(2000, 0, 3)).setUTCFullYear(0);
const lastInstant = new Date(Date.UTC(2000, 11, 29)).setUTCFullYear(9999);
const rfcInstant = fc.integer({ min: firstInstant, max: lastInstant });
const anyInstant = fc.integer({
    min: Date.UTC(-2000, 0, 1),
    max: Date.UTC(5000, 0, 1),
});

describe("format then parse round trips", () => {
    it("ISO date-times name the same instant in every zone and year", () => {
        fc.assert(
            fc.property(anyInstant, zone, (instant, timeZone) => {
                const text = formatIsoDateTime({
                    date: instant,
                    timeZone,
                }) as string;

                expect(parseIsoDateTime({ value: text })?.getTime()).toBe(
                    instant,
                );
                expect(
                    parseIsoDateTime({
                        value: formatIsoDateTime({
                            date: instant,
                            timeZone,
                            includeTimeZoneName: true,
                        }) as string,
                    })?.getTime(),
                ).toBe(instant);
            }),
        );
    });

    it("ISO dates name the first instant of the day written", () => {
        fc.assert(
            fc.property(anyInstant, zone, (instant, timeZone) => {
                const text = formatIsoDate({ date: instant, timeZone });
                const midnight = parseIsoDate({
                    value: text as string,
                    timeZone,
                })?.getTime() as number;

                expect(formatIsoDate({ date: midnight, timeZone })).toBe(text);
                expect(midnight).toBeLessThanOrEqual(instant);
                expect(instant - midnight).toBeLessThan(2 * 86_400_000);
            }),
        );
    });

    it("expanded years round trip through the ISO writers and parsers", () => {
        fc.assert(
            fc.property(
                fc.integer({
                    min: Date.UTC(-200_000, 0, 1),
                    max: Date.UTC(270_000, 0, 1),
                }),
                (instant) => {
                    expect(
                        parseIsoDateTime({
                            value: formatIsoDateTime({
                                date: instant,
                                timeZone: "UTC",
                            }) as string,
                        })?.getTime(),
                    ).toBe(instant);
                },
            ),
        );
    });

    it("HTTP dates round trip to the second for years 0 through 9999", () => {
        fc.assert(
            fc.property(
                fc.integer({
                    min: new Date(Date.UTC(2000, 0, 1)).setUTCFullYear(0),
                    max: new Date(Date.UTC(2000, 0, 1)).setUTCFullYear(9999),
                }),
                (instant) => {
                    const text = formatHttpDate(instant) as string;

                    expect(parseHttpDate(text)?.getTime()).toBe(
                        Math.floor(instant / 1000) * 1000,
                    );
                },
            ),
        );
    });

    it("RFC 2822 dates round trip to the second in every zone and year", () => {
        fc.assert(
            fc.property(rfcInstant, zone, (instant, timeZone) => {
                const text = formatRfc2822Date({ date: instant, timeZone });

                expect(parseRfc2822Date(text as string)?.getTime()).toBe(
                    Math.floor(instant / 1000) * 1000,
                );
            }),
        );
    });

    it("pattern text names the same wall time in every zone", () => {
        const patterns = [
            "yyyy-MM-dd HH:mm:ss.SSS",
            "y-M-d H:m:s.SSS",
            "yyyyMMddHHmmssSSS",
            "yyyyMMddHmm",
            "EEE, d MMM yyyy h:mm:ss a",
            "EEEE MMMM dd yyyy kk:mm",
            "G y MMMM d K:mm a",
            "yyyy-MM-dd'T'HH:mm",
            "dd/MM/yyyy hh:mm a",
        ];
        fc.assert(
            fc.property(
                anyInstant,
                zone.filter((name) => !name.startsWith("+")),
                fc.constantFrom(...patterns),
                (instant, timeZone, pattern) => {
                    const text = formatDate({
                        date: instant,
                        pattern,
                        timeZone,
                        locale: "en-US",
                    }) as string;
                    const parsed = parseDateWithPattern({
                        value: text,
                        pattern,
                        timeZone,
                        locale: "en-US",
                        referenceDate: instant,
                    });

                    expect(parsed).toBeDefined();
                    expect(
                        formatDate({
                            date: parsed as Date,
                            pattern,
                            timeZone,
                            locale: "en-US",
                        }),
                    ).toBe(text);
                },
            ),
        );
    });

    it("whole-minute offsets round trip in both writing styles", () => {
        fc.assert(
            fc.property(
                fc.integer({ min: -1439, max: 1439 }),
                fc.constantFrom("extended", "basic"),
                (offsetMinutes, style) => {
                    const text = formatUtcOffset({ offsetMinutes, style });

                    expect(parseUtcOffset(text as string)).toBe(
                        offsetMinutes + 0,
                    );
                },
            ),
        );
    });
});
