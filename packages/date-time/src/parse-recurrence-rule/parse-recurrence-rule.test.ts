import { describe, expect, it } from "vitest";
import {
    describeRecurrenceRule,
    getNextRecurrenceOccurrence,
    isValidRecurrenceRule,
    listRecurrenceOccurrences,
    parseRecurrenceRule,
} from "../recurrence.js";

const weekly = `DTSTART:20261126T090000Z
RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR`;

describe("recurrence", () => {
    it("expands every second week on Monday and Friday", () => {
        expect(
            parseRecurrenceRule(
                "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;RSCALE=GREGORIAN",
            ),
        ).toBeUndefined();
        expect(isValidRecurrenceRule(weekly)).toBe(true);
        const rule = parseRecurrenceRule(weekly);
        expect(rule).toBeDefined();
        if (rule === undefined) return;
        expect(describeRecurrenceRule(rule)).toBe(
            "Every 2 weeks on Monday and Friday",
        );
        expect(
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-12-12T00:00:00Z"),
            }).map((date) => date.toISOString()),
        ).toEqual([
            "2026-11-27T09:00:00.000Z",
            "2026-12-07T09:00:00.000Z",
            "2026-12-11T09:00:00.000Z",
        ]);
        const weekTen = parseRecurrenceRule(
            "DTSTART:20260101T090000Z\nRRULE:FREQ=YEARLY;BYWEEKNO=10;BYDAY=MO",
        );
        expect(
            listRecurrenceOccurrences({
                rule: weekTen ?? rule,
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2027-01-01T00:00:00Z"),
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-03-02T09:00:00.000Z"]);
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date("2026-11-26T09:00:00Z"),
                    frequency: "daily",
                },
                now: "2026-11-26T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
    });
});

describe("parseRecurrenceRule invalid parts and optional fields", () => {
    const header = "DTSTART:20260101T000000Z\n";

    it.each([
        {
            scenario: "a zero interval",
            text: `${header}RRULE:FREQ=DAILY;INTERVAL=0`,
        },
        { scenario: "a zero count", text: `${header}RRULE:FREQ=DAILY;COUNT=0` },
        {
            scenario: "an unreadable until",
            text: `${header}RRULE:FREQ=DAILY;UNTIL=bad`,
        },
        {
            scenario: "an unknown week start",
            text: `${header}RRULE:FREQ=DAILY;WKST=XX`,
        },
        {
            scenario: "an unknown BYDAY weekday",
            text: `${header}RRULE:FREQ=WEEKLY;BYDAY=XX`,
        },
        {
            scenario: "a non-numeric BYMONTH",
            text: `${header}RRULE:FREQ=DAILY;BYMONTH=a`,
        },
        {
            scenario: "an unknown rule part",
            text: `${header}RRULE:FREQ=DAILY;FOO=1`,
        },
        {
            scenario: "an unreadable RDATE",
            text: `${header}RRULE:FREQ=DAILY\nRDATE:bad`,
        },
        {
            scenario: "an unreadable EXDATE",
            text: `${header}RRULE:FREQ=DAILY\nEXDATE:bad`,
        },
        {
            scenario: "a start with a month that does not exist",
            text: "DTSTART:20261301T000000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "both COUNT and UNTIL",
            text: `${header}RRULE:FREQ=DAILY;COUNT=1;UNTIL=20260201T000000Z`,
        },
    ])("returns undefined for $scenario", ({ text }) => {
        expect(parseRecurrenceRule(text)).toBeUndefined();
    });

    it("throws a TypeError when the text is not a string", () => {
        expect(() => parseRecurrenceRule(5 as never)).toThrow(TypeError);
    });

    it("reads a date-only start and mixed date-only and date-time RDATE stamps", () => {
        const rule = parseRecurrenceRule(
            "DTSTART:20260101\nRRULE:FREQ=DAILY\nRDATE:20260102,20260103T040506Z",
        );
        expect(rule?.start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
        expect(
            rule?.additionalDates?.map((date) => date.toISOString()),
        ).toEqual(["2026-01-02T00:00:00.000Z", "2026-01-03T04:05:06.000Z"]);
    });

    it("reads weekday occurrences and the week start", () => {
        const rule = parseRecurrenceRule(
            `${header}RRULE:FREQ=MONTHLY;BYDAY=+1MO,-1FR,TU;WKST=SU`,
        );
        expect(rule?.weekStart).toBe(7);
        expect(rule?.byWeekday).toEqual([
            { weekday: 1, occurrence: 1 },
            { weekday: 5, occurrence: -1 },
            { weekday: 2 },
        ]);
        expect(
            parseRecurrenceRule(
                `${header}RRULE:FREQ=WEEKLY;BYDAY=+1MO;WKST=SU`,
            ),
        ).toBeUndefined();
    });

    it("reads every numeric list part", () => {
        const rule = parseRecurrenceRule(
            `${header}RRULE:FREQ=DAILY;BYYEARDAY=1;BYMONTHDAY=2;BYHOUR=3;BYMINUTE=4;BYSECOND=5;BYSETPOS=6;BYWEEKNO=7;BYMONTH=8`,
        );
        expect(rule).toMatchObject({
            byYearDay: [1],
            byMonthDay: [2],
            byHour: [3],
            byMinute: [4],
            bySecond: [5],
            bySetPosition: [6],
            byWeekNumber: [7],
            byMonth: [8],
        });
    });
});

describe("parseRecurrenceRule until and unreadable starts", () => {
    it("reads an until stamp", () => {
        expect(
            parseRecurrenceRule(
                "DTSTART:20260101T000000Z\nRRULE:FREQ=DAILY;UNTIL=20260201T000000Z",
            )?.until?.toISOString(),
        ).toBe("2026-02-01T00:00:00.000Z");
    });

    it("returns undefined for a DTSTART line that is not a stamp", () => {
        expect(
            parseRecurrenceRule("DTSTART:bad\nRRULE:FREQ=DAILY"),
        ).toBeUndefined();
    });
});
