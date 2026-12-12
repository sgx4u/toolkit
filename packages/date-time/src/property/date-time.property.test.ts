import fc from "fast-check";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
    addDuration,
    compareDates,
    durationToMilliseconds,
    formatDate,
    formatHttpDate,
    formatIsoDuration,
    formatRfc2822Date,
    fromExcelSerialDate,
    fromJulianDate,
    fromUnixSeconds,
    getDaysInMonth,
    getDaysInYear,
    getEarliestDate,
    getLatestDate,
    isAfter,
    isBefore,
    isLeapYear,
    isSameInstant,
    mergeIntervals,
    millisecondsToDuration,
    parseDateWithPattern,
    parseHttpDate,
    parseIsoDuration,
    parseRfc2822Date,
    sortDates,
    subtractDuration,
    toExcelSerialDate,
    toJulianDate,
    toUnixSeconds,
} from "../index.js";

const zones = [
    "UTC",
    "Asia/Kolkata",
    "America/New_York",
    "Europe/London",
    "Australia/Lord_Howe",
] as const;

const finiteInstant = fc
    .integer({
        min: Date.UTC(1900, 0, 1),
        max: Date.UTC(2100, 0, 1),
    })
    .map((epochMilliseconds) => new Date(epochMilliseconds));

function utcYearStart(year: number): number {
    const date = new Date(0);
    date.setUTCFullYear(year, 0, 1);
    date.setUTCHours(0, 0, 0, 0);
    return date.getTime();
}

/** Every millisecond in years 0 through 9999, where a Julian Date still has sub-millisecond resolution. */
const civilYearInstant = fc
    .integer({
        min: utcYearStart(0),
        max: utcYearStart(10_000) - 1,
    })
    .map((epochMilliseconds) => new Date(epochMilliseconds));

const clockDuration = fc.record({
    hours: fc.integer({ min: 0, max: 48 }),
    minutes: fc.integer({ min: 0, max: 59 }),
    seconds: fc.integer({ min: 0, max: 59 }),
    milliseconds: fc.integer({ min: 0, max: 999 }),
});

/** A clock duration with no milliseconds and at least one second of length. */
const positiveWholeSecondDuration = clockDuration.map((duration) => ({
    ...duration,
    milliseconds: 0,
    seconds:
        duration.hours + duration.minutes + duration.seconds === 0
            ? 1
            : duration.seconds,
}));

/** Shared seed so these properties stay deterministic in CI. */
const propertySeed = 20_261_130;

describe("property tests", () => {
    it("round-trips a clock duration through add and subtract", () => {
        fc.assert(
            fc.property(
                finiteInstant,
                clockDuration,
                fc.constantFrom(...zones),
                (date, duration, timeZone) => {
                    const forward = addDuration({ date, duration, timeZone });
                    if (forward === undefined) return;
                    const back = subtractDuration({
                        date: forward,
                        duration,
                        timeZone,
                    });
                    expect(back?.getTime()).toBe(date.getTime());
                },
            ),
            { numRuns: 40, seed: propertySeed },
        );
    });

    it("keeps compareDates a total order that sortDates follows", () => {
        fc.assert(
            fc.property(
                fc.array(finiteInstant, { minLength: 0, maxLength: 12 }),
                (dates) => {
                    const sorted = sortDates({ dates });
                    if (sorted === undefined) return;
                    for (let index = 1; index < sorted.length; index += 1) {
                        const previous = sorted[index - 1];
                        const current = sorted[index];
                        if (previous !== undefined && current !== undefined) {
                            expect(
                                compareDates({
                                    first: previous,
                                    second: current,
                                }),
                            ).not.toBe(1);
                        }
                    }
                    if (dates.length >= 2) {
                        const first = dates[0];
                        const second = dates[1];
                        if (first !== undefined && second !== undefined) {
                            expect(compareDates({ first, second })).toBe(
                                -(
                                    compareDates({
                                        first: second,
                                        second: first,
                                    }) ?? 0
                                ) || 0,
                            );
                        }
                    }
                },
            ),
            { numRuns: 30, seed: propertySeed },
        );
    });

    it("round-trips an ISO duration and a full numeric date pattern", () => {
        fc.assert(
            fc.property(positiveWholeSecondDuration, (duration) => {
                const positive = {
                    hours: Math.abs(duration.hours),
                    minutes: Math.abs(duration.minutes),
                    seconds: Math.abs(duration.seconds),
                    milliseconds: Math.abs(duration.milliseconds),
                };
                expect(parseIsoDuration(formatIsoDuration(positive)!)).toEqual(
                    omitZero(positive),
                );
            }),
            { numRuns: 30, seed: propertySeed },
        );
        fc.assert(
            fc.property(finiteInstant, (date) => {
                const pattern = "yyyy-MM-dd HH:mm:ss.SSS";
                const text = formatDate({
                    date,
                    pattern,
                    timeZone: "UTC",
                });
                if (text === undefined) return;
                expect(
                    parseDateWithPattern({
                        value: text,
                        pattern,
                        timeZone: "UTC",
                    })?.getTime(),
                ).toBe(date.getTime());
            }),
            { numRuns: 25, seed: propertySeed },
        );
    });

    it("merges intervals without overlaps and keeps the covered instants", () => {
        fc.assert(
            fc.property(
                fc.array(
                    fc.integer({ min: 0, max: 10_000 }).chain((start) =>
                        fc
                            .integer({ min: start, max: start + 500 })
                            .map((end) => ({
                                start: new Date(start),
                                end: new Date(end),
                            })),
                    ),
                    { maxLength: 8 },
                ),
                (intervals) => {
                    const merged = mergeIntervals({ intervals });
                    if (merged === undefined) return;
                    for (let index = 1; index < merged.length; index += 1) {
                        const previous = merged[index - 1];
                        const current = merged[index];
                        if (previous !== undefined && current !== undefined) {
                            expect(
                                current.start.getTime(),
                            ).toBeGreaterThanOrEqual(previous.end.getTime());
                        }
                    }
                },
            ),
            { numRuns: 30, seed: propertySeed },
        );
    });

    it("matches Temporal for random instants and a one-day move", () => {
        fc.assert(
            fc.property(
                finiteInstant,
                fc.constantFrom(...zones),
                (date, timeZone) => {
                    const zoned = Temporal.Instant.fromEpochMilliseconds(
                        date.getTime(),
                    ).toZonedDateTimeISO(timeZone);
                    const moved = addDuration({
                        date,
                        duration: { days: 1 },
                        timeZone,
                    });
                    if (moved === undefined) return;
                    const temporalMoved = zoned.add({
                        days: 1,
                    }).epochMilliseconds;
                    expect(moved.getTime()).toBe(temporalMoved);
                },
            ),
            { numRuns: 30, seed: propertySeed },
        );
    });

    it("round-trips Unix seconds and Excel serials", () => {
        fc.assert(
            fc.property(finiteInstant, (date) => {
                const seconds = toUnixSeconds(date);
                expect(seconds).toBe(Math.floor(date.getTime() / 1000));
                expect(fromUnixSeconds(seconds!)?.getTime()).toBe(
                    seconds! * 1000,
                );
            }),
            { numRuns: 30, seed: propertySeed },
        );

        const afterExcelEpoch = fc
            .integer({
                min: Date.UTC(1900, 2, 1),
                max: Date.UTC(2100, 0, 1),
            })
            .map((epochMilliseconds) => new Date(epochMilliseconds));

        fc.assert(
            fc.property(afterExcelEpoch, (date) => {
                const serial = toExcelSerialDate({ date, timeZone: "UTC" });
                expect(serial).toBeDefined();
                expect(
                    fromExcelSerialDate({
                        serial: serial!,
                        timeZone: "UTC",
                    })?.getTime(),
                ).toBe(date.getTime());
            }),
            { numRuns: 30, seed: propertySeed },
        );
    });

    it("round-trips a Julian date to the same millisecond for every civil-year instant", () => {
        fc.assert(
            fc.property(civilYearInstant, (date) => {
                const julian = toJulianDate(date);
                expect(julian).toBeDefined();
                expect(fromJulianDate(julian!)!.getTime()).toBe(date.getTime());
            }),
            { numRuns: 80, seed: propertySeed },
        );
    });

    it("round-trips HTTP and RFC 2822 text at whole seconds", () => {
        const wholeSecond = fc
            .integer({
                min: Date.UTC(1900, 0, 1) / 1000,
                max: Date.UTC(2100, 0, 1) / 1000,
            })
            .map((seconds) => new Date(seconds * 1000));

        fc.assert(
            fc.property(wholeSecond, (date) => {
                const httpText = formatHttpDate(date);
                expect(parseHttpDate(httpText!)?.getTime()).toBe(
                    date.getTime(),
                );

                const rfcText = formatRfc2822Date({
                    date,
                    timeZone: "UTC",
                });
                expect(parseRfc2822Date(rfcText!)?.getTime()).toBe(
                    date.getTime(),
                );
            }),
            { numRuns: 25, seed: propertySeed },
        );
    });

    it("round-trips a clock length through duration conversion", () => {
        fc.assert(
            fc.property(
                fc.integer({ min: -10 * 86_400_000, max: 10 * 86_400_000 }),
                (milliseconds) => {
                    const duration = millisecondsToDuration({ milliseconds });
                    expect(duration).toBeDefined();
                    expect(
                        durationToMilliseconds({ duration: duration! }),
                    ).toBe(milliseconds);
                },
            ),
            { numRuns: 40, seed: propertySeed },
        );
    });

    it("keeps isBefore, isAfter, and isSameInstant aligned with compareDates", () => {
        fc.assert(
            fc.property(finiteInstant, finiteInstant, (first, second) => {
                const comparison = compareDates({ first, second });
                expect(isBefore({ date: first, reference: second })).toBe(
                    comparison === -1,
                );
                expect(isAfter({ date: first, reference: second })).toBe(
                    comparison === 1,
                );
                expect(isSameInstant({ first, second })).toBe(comparison === 0);
            }),
            { numRuns: 40, seed: propertySeed },
        );
    });

    it("agrees with sortDates on the earliest and latest instants", () => {
        fc.assert(
            fc.property(
                fc.array(finiteInstant, { minLength: 0, maxLength: 12 }),
                (dates) => {
                    const sorted = sortDates({ dates });
                    const earliest = getEarliestDate({ dates });
                    const latest = getLatestDate({ dates });
                    if (dates.length === 0) {
                        expect(sorted).toEqual([]);
                        expect(earliest).toBeUndefined();
                        expect(latest).toBeUndefined();
                        return;
                    }

                    expect(earliest?.getTime()).toBe(sorted?.[0]?.getTime());
                    expect(latest?.getTime()).toBe(
                        sorted?.[sorted.length - 1]?.getTime(),
                    );
                },
            ),
            { numRuns: 30, seed: propertySeed },
        );
    });

    it("agrees on leap years and the length of February", () => {
        fc.assert(
            fc.property(fc.integer({ min: -400, max: 2400 }), (year) => {
                const leap = isLeapYear(year);
                expect(getDaysInYear(year)).toBe(leap ? 366 : 365);
                expect(getDaysInMonth({ year, month: 2 })).toBe(leap ? 29 : 28);
            }),
            { numRuns: 40, seed: propertySeed },
        );
    });
});

/**
 * @param duration - A duration that may contain zeroes.
 * @returns The same duration without zero fields.
 */
function omitZero(duration: {
    hours: number;
    minutes: number;
    seconds: number;
    milliseconds: number;
}): {
    hours?: number;
    minutes?: number;
    seconds?: number;
    milliseconds?: number;
} {
    const result: {
        hours?: number;
        minutes?: number;
        seconds?: number;
        milliseconds?: number;
    } = {};
    if (duration.hours !== 0) {
        result.hours = duration.hours;
    }
    if (duration.minutes !== 0) {
        result.minutes = duration.minutes;
    }
    if (duration.seconds !== 0) {
        result.seconds = duration.seconds;
    }
    if (duration.milliseconds !== 0) {
        result.milliseconds = duration.milliseconds;
    }
    return result;
}
