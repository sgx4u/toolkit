import { describe, expect, it } from "vitest";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import { parseRecurrenceRule } from "../parse-recurrence-rule/parse-recurrence-rule.js";
import { formatRecurrenceRule } from "./format-recurrence-rule.js";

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

    it("writes a start in the first pass of a repeated hour and refuses the second", () => {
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
        ).toBeUndefined();
        // The second pass has its own name in UTC.
        expect(
            formatRecurrenceRule({
                frequency: "daily",
                start: new Date("2024-11-03T06:30:00Z"),
            }),
        ).toBe("DTSTART:20241103T063000Z\nRRULE:FREQ=DAILY");
        // Milliseconds are dropped, not a reason to refuse.
        expect(
            formatRecurrenceRule({
                ...rule,
                start: new Date("2024-11-03T05:30:00.500Z"),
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
});

describe("formatRecurrenceRule every optional part", () => {
    it.each([
        { frequency: "hourly", count: 5, field: "excludedDates" },
        { frequency: "daily", count: 2, field: "additionalDates" },
    ] as const)(
        "keeps the second pass of a repeated hour in $field",
        ({ field, ...rule }) => {
            const written = {
                ...rule,
                start: new Date("2024-11-03T03:30:00Z"),
                timeZone: "America/New_York",
                [field]: [new Date("2024-11-03T06:30:00Z")],
            };
            const text = formatRecurrenceRule(written);
            const occurrences = (read: typeof written) =>
                listRecurrenceOccurrences({
                    rule: read,
                    start: "2024-11-01T00:00:00Z",
                    end: "2024-11-10T00:00:00Z",
                });

            expect(text).toMatch(/\n(?:RDATE|EXDATE):20241103T063000Z$/);
            expect(
                occurrences(parseRecurrenceRule(text!) as typeof written),
            ).toEqual(occurrences(written));
        },
    );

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

    it("returns undefined for a rule RFC 5545 does not allow and for an unusable zone", () => {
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
        expect(
            formatRecurrenceRule({
                start,
                frequency: "daily",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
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

describe("formatRecurrenceRule zones RFC 5545 cannot name", () => {
    const rule = {
        start: new Date("2026-01-01T00:00:00Z"),
        frequency: "daily" as const,
        additionalDates: [new Date("2026-02-01T00:00:00Z")],
    };

    it("writes Z stamps and no TZID for UTC", () => {
        const text = formatRecurrenceRule({ ...rule, timeZone: "UTC" });
        expect(text).toBe(
            "DTSTART:20260101T000000Z\nRRULE:FREQ=DAILY\nRDATE:20260201T000000Z",
        );
        expect(parseRecurrenceRule(text as string)).toEqual(rule);
    });

    it.each(["+05:30", "+00:00", "-0800"])(
        "returns undefined for the fixed offset %s",
        (timeZone) => {
            expect(formatRecurrenceRule({ ...rule, timeZone })).toBeUndefined();
        },
    );

    it("does not change a frozen rule or its Date", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const time = start.getTime();
        const frozen = Object.freeze({
            start,
            frequency: "daily" as const,
        });
        expect(formatRecurrenceRule(frozen)).toBe(
            "DTSTART:20260101T000000Z\nRRULE:FREQ=DAILY",
        );
        expect(start.getTime()).toBe(time);
    });
});
