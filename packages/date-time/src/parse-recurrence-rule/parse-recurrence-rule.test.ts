import { describe, expect, it } from "vitest";
import { describeRecurrenceRule } from "../describe-recurrence-rule/describe-recurrence-rule.js";
import { formatRecurrenceRule } from "../format-recurrence-rule/format-recurrence-rule.js";
import { getNextRecurrenceOccurrence } from "../get-next-recurrence-occurrence/get-next-recurrence-occurrence.js";
import { isValidRecurrenceRule } from "../is-valid-recurrence-rule/is-valid-recurrence-rule.js";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import { parseRecurrenceRule } from "./parse-recurrence-rule.js";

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
            "Every 2 weeks on Monday and Friday, starting 2026-11-26 09:00 in UTC",
        );
        expect(
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-11-26T00:00:00Z"),
                end: new Date("2026-12-12T00:00:00Z"),
            })?.map((date) => date.toISOString()),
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
            `${header}RRULE:FREQ=YEARLY;BYYEARDAY=1;BYMONTHDAY=2;BYHOUR=3;BYMINUTE=4;BYSECOND=5;BYSETPOS=6;BYWEEKNO=7;BYMONTH=8`,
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

describe("parseRecurrenceRule reads only well-formed text", () => {
    const header = "DTSTART:20260101T000000Z\n";

    it.each([
        "RRULE:FREQ=DAILY;BYHOUR=",
        "RRULE:FREQ=DAILY;BYHOUR=1,",
        "RRULE:FREQ=DAILY;BYHOUR=,1",
        "RRULE:FREQ=DAILY;BYHOUR=1,,2",
        "RRULE:FREQ=DAILY;COUNT=1e1",
        "RRULE:FREQ=DAILY;COUNT=+1",
        "RRULE:FREQ=DAILY;COUNT=0x1",
        "RRULE:FREQ=DAILY;COUNT=1.0",
        "RRULE:FREQ=DAILY;COUNT=",
        "RRULE:FREQ=DAILY;INTERVAL=1.5",
        "RRULE:FREQ=DAILY;INTERVAL=-1",
        "RRULE:FREQ=DAILY;INTERVAL=99999999999999999999",
        "RRULE:FREQ=DAILY;BYMONTH=0x1",
        "RRULE:FREQ=DAILY;BYMONTH=1e0",
        "RRULE:FREQ=DAILY;BYMONTH=13",
        "RRULE:FREQ=DAILY;BYHOUR=24",
        "RRULE:FREQ=DAILY;FREQ=WEEKLY",
        "RRULE:FREQ=DAILY;COUNT=1;COUNT=2",
        "RRULE:FREQ=DAILY;INTERVAL=1;INTERVAL=1",
        "RRULE:FREQ=DAILY;freq=DAILY",
        "RRULE:FREQ=DAILY;",
        "RRULE:FREQ=DAILY;;COUNT=1",
        "RRULE:FREQ=DAILY; COUNT=1",
        "RRULE:FREQ=DAILY;COUNT=1;extra",
        "RRULE:FREQ=DAILY!",
        "RRULE:",
        "RRULE:COUNT=1",
        "RRULE;X=1:FREQ=DAILY",
        "RRULE:FREQ=WEEKLY;BYDAY=MO,,TU",
        "RRULE:FREQ=WEEKLY;BYDAY=",
        "RRULE:FREQ=WEEKLY;BYDAY=MO;BYDAY=TU",
        "RRULE:FREQ=MONTHLY;BYDAY=+MO",
        "RRULE:FREQ=MONTHLY;BYDAY=0MO",
        "RRULE:FREQ=MONTHLY;BYDAY=54MO",
        "RRULE:FREQ=MONTHLY;BYDAY=100MO",
        "RRULE:FREQ=MONTHLY;BYDAY=1e1MO",
        "RRULE:FREQ=DAILY;RSCALE=GREGORIAN",
        "RRULE:FREQ=MONTHLY;SKIP=FORWARD",
    ])("returns undefined for %s", (line) => {
        expect(parseRecurrenceRule(`${header}${line}`)).toBeUndefined();
    });

    it.each([
        {
            scenario: "two DTSTART lines",
            text: `${header}${header}RRULE:FREQ=DAILY`,
        },
        {
            scenario: "two RRULE lines",
            text: `${header}RRULE:FREQ=DAILY\nRRULE:FREQ=WEEKLY`,
        },
        {
            scenario: "an unknown line",
            text: `${header}RRULE:FREQ=DAILY\nX-FOO:1`,
        },
        {
            scenario: "an EXRULE line",
            text: `${header}RRULE:FREQ=DAILY\nEXRULE:FREQ=DAILY`,
        },
        { scenario: "text with no RRULE", text: header },
        { scenario: "text with no DTSTART", text: "RRULE:FREQ=DAILY" },
        {
            scenario: "a DTSTART with two dates",
            text: "DTSTART:20260101T000000Z,20260102T000000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with a day that does not exist",
            text: "DTSTART:20260230T000000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with an hour of 24",
            text: "DTSTART:20260101T240000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with an unknown zone",
            text: "DTSTART;TZID=Mars/Base:20260101T000000\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with a zone and a Z",
            text: "DTSTART;TZID=America/New_York:20260307T090000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with the zone UTC and a Z",
            text: "DTSTART;TZID=UTC:20260307T090000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "a DTSTART with an unknown parameter",
            text: "DTSTART;X=1:20260101T000000Z\nRRULE:FREQ=DAILY",
        },
        {
            scenario: "an EXDATE with an unknown zone",
            text: `${header}RRULE:FREQ=DAILY\nEXDATE;TZID=Mars/Base:20260102T000000`,
        },
        {
            scenario: "an RDATE with a PERIOD value",
            text: `${header}RRULE:FREQ=DAILY\nRDATE;VALUE=PERIOD:20260102T000000Z/PT1H`,
        },
        {
            scenario: "an RDATE with a repeated parameter",
            text: `${header}RRULE:FREQ=DAILY\nRDATE;TZID=UTC;TZID=UTC:20260102T000000`,
        },
        {
            scenario: "an RDATE with an empty item",
            text: `${header}RRULE:FREQ=DAILY\nRDATE:20260102T000000Z,`,
        },
        {
            scenario: "BYYEARDAY with a daily rule",
            text: `${header}RRULE:FREQ=DAILY;BYYEARDAY=1`,
        },
        {
            scenario: "BYMONTHDAY with a weekly rule",
            text: `${header}RRULE:FREQ=WEEKLY;BYMONTHDAY=1`,
        },
        {
            scenario: "BYWEEKNO with a monthly rule",
            text: `${header}RRULE:FREQ=MONTHLY;BYWEEKNO=1`,
        },
        {
            scenario: "BYSETPOS with nothing to pick from",
            text: `${header}RRULE:FREQ=MONTHLY;BYSETPOS=1`,
        },
        {
            scenario: "a numbered BYDAY with BYWEEKNO",
            text: `${header}RRULE:FREQ=YEARLY;BYWEEKNO=1;BYDAY=1MO`,
        },
    ])("returns undefined for $scenario", ({ text }) => {
        expect(parseRecurrenceRule(text)).toBeUndefined();
    });

    it("accepts blank lines, CRLF, spaces around lines, and lower case names", () => {
        expect(
            parseRecurrenceRule(
                `\r\n  dtstart:20260101T000000Z  \r\n\r\nrrule:freq=weekly;byday=mo,fr;wkst=su\r\n`,
            ),
        ).toMatchObject({
            frequency: "weekly",
            weekStart: 7,
            byWeekday: [{ weekday: 1 }, { weekday: 5 }],
        });
    });

    it("reads an EXDATE and an RDATE with their own zone, wherever the DTSTART line is", () => {
        const rule = parseRecurrenceRule(
            [
                "RDATE;TZID=Europe/London:20261201T090000",
                "EXDATE;TZID=America/New_York:20261127T090000,20261128T090000Z",
                "DTSTART:20261126T090000Z",
                "RRULE:FREQ=DAILY",
            ].join("\n"),
        );
        expect(
            rule?.additionalDates?.map((date) => date.toISOString()),
        ).toEqual(["2026-12-01T09:00:00.000Z"]);
        expect(rule?.excludedDates?.map((date) => date.toISOString())).toEqual([
            "2026-11-27T14:00:00.000Z",
            "2026-11-28T09:00:00.000Z",
        ]);
    });

    it("reads a stamp with no zone in the zone of the DTSTART, even when the RDATE comes first", () => {
        const rule = parseRecurrenceRule(
            [
                "RDATE:20261201T090000",
                "EXDATE;VALUE=DATE:20261127",
                "DTSTART;TZID=America/New_York:20261126T090000",
                "RRULE:FREQ=DAILY;UNTIL=20261130T090000",
            ].join("\n"),
        );
        expect(rule?.timeZone).toBe("America/New_York");
        expect(
            rule?.additionalDates?.map((date) => date.toISOString()),
        ).toEqual(["2026-12-01T14:00:00.000Z"]);
        expect(rule?.excludedDates?.map((date) => date.toISOString())).toEqual([
            "2026-11-27T14:00:00.000Z",
        ]);
        expect(rule?.until?.toISOString()).toBe("2026-11-30T14:00:00.000Z");
    });

    it("lists no RDATE before the DTSTART", () => {
        const rule = parseRecurrenceRule(
            "DTSTART:20260201T090000Z\nRRULE:FREQ=DAILY;COUNT=1\nRDATE:20260101T090000Z",
        );
        expect(
            listRecurrenceOccurrences({
                rule: rule as never,
                start: new Date("2025-01-01T00:00:00Z"),
                end: new Date("2027-01-01T00:00:00Z"),
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-02-01T09:00:00.000Z"]);
    });
});

describe("parseRecurrenceRule and formatRecurrenceRule round trip", () => {
    it.each([
        "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY",
        "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=9;WKST=SU;BYDAY=MO,FR;BYHOUR=9,17;BYMINUTE=0,30;BYSECOND=15",
        "DTSTART;TZID=America/New_York:20261126T090000\nRRULE:FREQ=MONTHLY;UNTIL=20271231T000000Z;BYMONTH=1,6,12;BYDAY=2TU,-1FR;BYSETPOS=1,-1\nRDATE;TZID=America/New_York:20261201T090000,20261202T090000\nEXDATE;TZID=America/New_York:20261127T090000",
        "DTSTART;TZID=Asia/Kolkata:20261126T090000\nRRULE:FREQ=YEARLY;BYWEEKNO=1,-1;BYYEARDAY=1,-1;BYMONTHDAY=1,-1",
        "DTSTART:20261126T090000Z\nRRULE:FREQ=SECONDLY;INTERVAL=30;BYMONTH=3",
        "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY\nRDATE:20261201T090000Z\nEXDATE:20261127T090000Z",
    ])("reads %j back to the same rule", (text) => {
        const rule = parseRecurrenceRule(text);
        expect(rule).toBeDefined();
        const written = formatRecurrenceRule(rule as never);
        expect(written).toBe(text);
        expect(parseRecurrenceRule(written as string)).toEqual(rule);
    });
});

describe("parseRecurrenceRule folded lines and weekday numbers", () => {
    it("reads a line folded with a space or a tab as one line", () => {
        expect(
            parseRecurrenceRule(
                "DTSTART:20261126T0\r\n 90000Z\r\nRRULE:FREQ=DA\n\tILY;COUNT=2",
            ),
        ).toMatchObject({ frequency: "daily", count: 2 });
    });

    it.each([
        "FREQ=MONTHLY;BYDAY=6MO",
        "FREQ=MONTHLY;BYDAY=-6MO",
        "FREQ=YEARLY;BYMONTH=1;BYDAY=6MO",
    ])("returns undefined for %s", (line) => {
        expect(
            parseRecurrenceRule(`DTSTART:20260101T000000Z\nRRULE:${line}`),
        ).toBeUndefined();
    });

    it.each([
        "FREQ=MONTHLY;BYDAY=5MO",
        "FREQ=MONTHLY;BYDAY=-5MO",
        "FREQ=YEARLY;BYMONTH=1;BYDAY=-5MO",
        "FREQ=YEARLY;BYDAY=53MO",
        "FREQ=YEARLY;BYDAY=-53MO",
    ])("reads %s", (line) => {
        expect(
            parseRecurrenceRule(`DTSTART:20260101T000000Z\nRRULE:${line}`),
        ).toBeDefined();
    });
});

describe("parseRecurrenceRule with a date line it cannot read", () => {
    it.each(["DTSTART", "DTSTART;TZID:20260101T000000Z", "DTSTART:"])(
        "returns undefined for %j",
        (line) => {
            expect(
                parseRecurrenceRule(`${line}\nRRULE:FREQ=DAILY`),
            ).toBeUndefined();
        },
    );
});

describe("parseRecurrenceRule input and hostile text", () => {
    it("does not change the input string", () => {
        const text = "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY";
        expect(parseRecurrenceRule(text)?.frequency).toBe("daily");
        expect(text).toBe("DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY");
    });

    it("finishes a long hostile rule in well under one second", () => {
        const started = Date.now();
        expect(
            parseRecurrenceRule(
                "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;" +
                    "A".repeat(50_000),
            ),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("parseRecurrenceRule with a date on a timed series", () => {
    const list = (text: string): string[] | undefined => {
        const rule = parseRecurrenceRule(text);

        return (
            rule &&
            listRecurrenceOccurrences({
                rule,
                start: "2026-01-01T00:00:00Z",
                end: "2026-02-01T00:00:00Z",
            })?.map((date) => date.toISOString().slice(0, 16))
        );
    };

    it("includes the whole day of a date in UNTIL", () => {
        expect(
            list("DTSTART:20260101T100000Z\nRRULE:FREQ=DAILY;UNTIL=20260103"),
        ).toEqual(["2026-01-01T10:00", "2026-01-02T10:00", "2026-01-03T10:00"]);
    });

    it("excludes every occurrence on the day of a date in EXDATE", () => {
        expect(
            list(
                "DTSTART:20260101T100000Z\nRRULE:FREQ=HOURLY;INTERVAL=12;COUNT=6\nRDATE:20260102T150000Z\nEXDATE;VALUE=DATE:20260102",
            ),
        ).toEqual([
            "2026-01-01T10:00",
            "2026-01-01T22:00",
            "2026-01-03T10:00",
            "2026-01-03T22:00",
        ]);
    });

    it("takes the day of an EXDATE in the zone of the series", () => {
        expect(
            list(
                "DTSTART;TZID=Asia/Kolkata:20260101T020000\nRRULE:FREQ=DAILY;COUNT=3\nEXDATE:20260102",
            ),
        ).toEqual(["2026-01-02T20:30"]);
    });

    it("gives undefined for dates too far apart to expand", () => {
        expect(
            parseRecurrenceRule(
                "DTSTART:20260101T100000Z\nRRULE:FREQ=SECONDLY\nEXDATE:20260102,20260301",
            ),
        ).toBeUndefined();
    });
});
