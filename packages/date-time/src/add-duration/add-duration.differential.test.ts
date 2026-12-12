import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
    addDurationToInstant,
    differenceInInstantUnit,
    durationBetweenInstants,
    roundInstant,
    startOfInstant,
} from "../utils/arithmetic.util.js";
import { readDateParts } from "../utils/time-zone.util.js";

const zones = [
    "UTC",
    "Asia/Kolkata",
    "America/New_York",
    "Europe/London",
    "America/Santiago",
    "Australia/Lord_Howe",
    "Pacific/Chatham",
] as const;

describe("arithmetic against Temporal", () => {
    it("matches create, add, start, difference, and round on fixed instants", () => {
        const instants = [
            Date.UTC(2024, 0, 31, 15, 0, 0),
            Date.UTC(2024, 2, 10, 6, 30, 0),
            Date.UTC(2024, 10, 3, 6, 30, 0),
            Date.UTC(2026, 1, 28, 18, 30, 0),
            Date.UTC(1904, 5, 1, 17, 32, 11),
            Date.UTC(2024, 8, 8, 3, 30, 0),
        ];
        for (const timeZone of zones) {
            for (const instant of instants) {
                const zoned =
                    Temporal.Instant.fromEpochMilliseconds(
                        instant,
                    ).toZonedDateTimeISO(timeZone);
                expect(
                    readDateParts({ epochMilliseconds: instant, timeZone })
                        .year,
                ).toBe(zoned.year);
                expect(
                    readDateParts({ epochMilliseconds: instant, timeZone })
                        .month,
                ).toBe(zoned.month);
                expect(
                    readDateParts({ epochMilliseconds: instant, timeZone }).day,
                ).toBe(zoned.day);
                expect(
                    readDateParts({ epochMilliseconds: instant, timeZone })
                        .hour,
                ).toBe(zoned.hour);
                expect(
                    readDateParts({ epochMilliseconds: instant, timeZone })
                        .offsetMinutes,
                ).toBeCloseTo(zoned.offsetNanoseconds / 60_000_000_000, 6);

                const added = addDurationToInstant({
                    functionName: "addDuration",
                    epochMilliseconds: instant,
                    duration: { months: 1, days: 1, hours: 3 },
                    timeZone,
                    disambiguation: "compatible",
                    overflow: "constrain",
                });
                const temporalAdded = zoned.add({
                    months: 1,
                    days: 1,
                    hours: 3,
                }).epochMilliseconds;
                expect(added).toBe(temporalAdded);

                const started = startOfInstant({
                    epochMilliseconds: instant,
                    unit: "day",
                    timeZone,
                    weekStartsOn: 1,
                });
                expect(started).toBe(zoned.startOfDay().epochMilliseconds);

                const monthStart = startOfInstant({
                    epochMilliseconds: instant,
                    unit: "month",
                    timeZone,
                    weekStartsOn: 1,
                });
                expect(monthStart).toBe(
                    zoned.with({
                        day: 1,
                        hour: 0,
                        minute: 0,
                        second: 0,
                        millisecond: 0,
                    }).epochMilliseconds,
                );
            }
        }
    });

    it("round-trips a duration between two instants", () => {
        const earlier = Date.UTC(2024, 0, 31, 10, 15, 30, 250);
        const later = Date.UTC(2026, 2, 10, 7, 30, 0, 0);
        for (const timeZone of zones) {
            const duration = durationBetweenInstants({
                functionName: "addDuration",
                laterEpoch: later,
                earlierEpoch: earlier,
                timeZone,
                largestUnit: "year",
                smallestUnit: "millisecond",
            });
            const added = addDurationToInstant({
                functionName: "addDuration",
                epochMilliseconds: earlier,
                duration,
                timeZone,
                disambiguation: "compatible",
                overflow: "constrain",
            });
            expect(added).toBe(later);
            expect(
                differenceInInstantUnit({
                    functionName: "addDuration",
                    laterEpoch: later,
                    earlierEpoch: earlier,
                    unit: "hour",
                    timeZone,
                    rounding: "truncate",
                }),
            ).toBe(Math.trunc((later - earlier) / 3_600_000));
        }
    });

    it("rounds 10:07:30 up to the next 15 minutes", () => {
        const instant = Date.UTC(2024, 5, 15, 10, 7, 30);
        expect(
            roundInstant({
                functionName: "addDuration",
                epochMilliseconds: instant,
                unit: "minute",
                timeZone: "UTC",
                weekStartsOn: 1,
                increment: 15,
                mode: "nearest",
            }),
        ).toBe(Date.UTC(2024, 5, 15, 10, 15, 0));
        expect(
            roundInstant({
                functionName: "addDuration",
                epochMilliseconds: instant,
                unit: "minute",
                timeZone: "UTC",
                weekStartsOn: 1,
                increment: 15,
                mode: "down",
            }),
        ).toBe(Date.UTC(2024, 5, 15, 10, 0, 0));
    });
});
