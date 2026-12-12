import { describe, expect, it } from "vitest";
import { formatRecurrenceRule } from "../recurrence.js";

describe("formatRecurrenceRule", () => {
    it("writes a monthly rule with a weekday occurrence", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("2024-12-31T00:00:00Z"),
                frequency: "monthly",
                interval: 1,
                byWeekday: [{ weekday: 2, occurrence: -1 }],
            }),
        ).toBe("DTSTART:20241231T000000Z\nRRULE:FREQ=MONTHLY;BYDAY=-1TU");
    });

    it("omits the default interval and writes an excluded leap-day instant", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("2024-02-29T12:00:00Z"),
                frequency: "yearly",
                excludedDates: [new Date("2028-02-29T12:00:00Z")],
            }),
        ).toBe(
            "DTSTART:20240229T120000Z\nRRULE:FREQ=YEARLY\nEXDATE:20280229T120000Z",
        );
    });

    it("writes both copies of the fall-back hour as 01:30 in New York", () => {
        const rule = {
            frequency: "daily" as const,
            timeZone: "America/New_York",
        };
        expect(
            formatRecurrenceRule({
                ...rule,
                start: new Date("2024-11-03T05:30:00Z"),
            }),
        ).toBe(
            "DTSTART;TZID=America/New_York:20241103T013000\nRRULE:FREQ=DAILY",
        );
        expect(
            formatRecurrenceRule({
                ...rule,
                start: new Date("2024-11-03T06:30:00Z"),
            }),
        ).toBe(
            "DTSTART;TZID=America/New_York:20241103T013000\nRRULE:FREQ=DAILY",
        );
        expect(
            formatRecurrenceRule({
                ...rule,
                start: new Date("2024-03-10T06:30:00Z"),
            }),
        ).toBe(
            "DTSTART;TZID=America/New_York:20240310T013000\nRRULE:FREQ=DAILY",
        );
    });

    it("throws when the rule is missing", () => {
        expect(() => formatRecurrenceRule(null as never)).toThrow(TypeError);
    });
});

describe("formatRecurrenceRule every optional part", () => {
    it("writes interval, count, week start, weekday occurrences, set positions, extra dates, and excluded dates", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("2026-01-01T09:00:00Z"),
                frequency: "monthly",
                interval: 2,
                count: 5,
                weekStart: 7,
                byWeekday: [{ weekday: 1, occurrence: 2 }, { weekday: 3 }],
                bySetPosition: [1],
                additionalDates: [new Date("2026-02-01T09:00:00Z")],
                excludedDates: [new Date("2026-03-01T09:00:00Z")],
            }),
        ).toBe(
            "DTSTART:20260101T090000Z\nRRULE:FREQ=MONTHLY;INTERVAL=2;COUNT=5;WKST=SU;BYDAY=2MO,WE;BYSETPOS=1\nRDATE:20260201T090000Z\nEXDATE:20260301T090000Z",
        );
    });

    it("writes an until stamp in UTC", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("2026-01-01T09:00:00Z"),
                frequency: "daily",
                until: new Date("2026-02-01T09:00:00Z"),
            }),
        ).toBe(
            "DTSTART:20260101T090000Z\nRRULE:FREQ=DAILY;UNTIL=20260201T090000Z",
        );
    });
});

describe("formatRecurrenceRule extra and excluded dates", () => {
    it("writes the dates of a zoned rule in that zone", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("2026-11-26T14:00:00Z"),
                timeZone: "America/New_York",
                frequency: "daily",
                additionalDates: [new Date("2026-12-01T14:00:00Z")],
                excludedDates: [
                    new Date("2026-11-27T14:00:00Z"),
                    new Date("2026-11-28T14:00:00Z"),
                ],
            }),
        ).toBe(
            [
                "DTSTART;TZID=America/New_York:20261126T090000",
                "RRULE:FREQ=DAILY",
                "RDATE;TZID=America/New_York:20261201T090000",
                "EXDATE;TZID=America/New_York:20261127T090000,20261128T090000",
            ].join("\n"),
        );
    });

    it("returns undefined for a rule RFC 5545 does not allow and throws for an unusable zone", () => {
        const start = new Date("2026-11-26T14:00:00Z");
        expect(
            formatRecurrenceRule({ start, frequency: "weekly", interval: 0 }),
        ).toBeUndefined();
        expect(
            formatRecurrenceRule({
                start,
                frequency: "weekly",
                byWeekday: [{ weekday: 1, occurrence: 1 }],
            }),
        ).toBeUndefined();
        expect(() =>
            formatRecurrenceRule({
                start,
                frequency: "daily",
                timeZone: "Mars/Base",
            }),
        ).toThrow(
            'formatRecurrenceRule: expected "rule.timeZone" to be an IANA time zone or ±HH:mm offset, but received "Mars/Base".',
        );
    });
});

describe("formatRecurrenceRule years and milliseconds", () => {
    const start = new Date("2026-01-01T09:00:00Z");

    it.each([
        {
            scenario: "a start in year 10000",
            rule: {
                start: new Date("+010000-01-01T00:00:00Z"),
                frequency: "daily" as const,
            },
        },
        {
            scenario: "a start before year 0",
            rule: {
                start: new Date("-000001-01-01T00:00:00Z"),
                frequency: "daily" as const,
            },
        },
        {
            scenario: "an until in year 10000",
            rule: {
                start,
                frequency: "daily" as const,
                until: new Date("+010000-01-01T00:00:00Z"),
            },
        },
        {
            scenario: "an RDATE in year 10000",
            rule: {
                start,
                frequency: "daily" as const,
                additionalDates: [new Date("+010000-01-01T00:00:00Z")],
            },
        },
        {
            scenario: "an EXDATE before year 0",
            rule: {
                start,
                frequency: "daily" as const,
                excludedDates: [new Date("-000001-01-01T00:00:00Z")],
            },
        },
        {
            scenario: "a year that is 10000 in the zone only",
            rule: {
                start,
                timeZone: "Pacific/Kiritimati",
                frequency: "daily" as const,
                additionalDates: [new Date("+009999-12-31T12:00:00Z")],
            },
        },
    ])("returns undefined for $scenario", ({ rule }) => {
        expect(formatRecurrenceRule(rule)).toBeUndefined();
    });

    it("writes years 0000 and 9999 and drops milliseconds", () => {
        expect(
            formatRecurrenceRule({
                start: new Date("0000-01-01T00:00:00.500Z"),
                frequency: "daily",
                until: new Date("9999-12-31T23:59:59Z"),
            }),
        ).toBe(
            "DTSTART:00000101T000000Z\nRRULE:FREQ=DAILY;UNTIL=99991231T235959Z",
        );
    });
});
