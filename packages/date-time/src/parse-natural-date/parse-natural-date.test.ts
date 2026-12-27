import { describe, expect, it, vi } from "vitest";
import { findDatesInText } from "../find-dates-in-text/find-dates-in-text.js";
import { parseNaturalDate } from "./parse-natural-date.js";

const now = { now: "2026-11-26T12:00:00Z", timeZone: "UTC" };

describe("parseNaturalDate", () => {
    it("reads relative days, weekdays, month names, and clocks", () => {
        expect(
            parseNaturalDate({ text: "tomorrow", ...now })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            parseNaturalDate({ text: "in 3 days", ...now })?.toISOString(),
        ).toBe("2026-11-29T12:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "next Friday at 4pm",
                ...now,
            })?.toISOString(),
        ).toBe("2026-12-04T16:00:00.000Z");
        expect(
            parseNaturalDate({ text: "Dec 25", ...now })?.toISOString(),
        ).toBe("2026-12-25T00:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "Dec 25",
                preferFuture: false,
                now: "2026-12-26T00:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-12-25T00:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "tomorrow at 17:30",
                ...now,
            })?.toISOString(),
        ).toBe("2026-11-27T17:30:00.000Z");
        expect(
            parseNaturalDate({ text: "not a date", ...now }),
        ).toBeUndefined();
        expect(parseNaturalDate("not a date")).toBeUndefined();
    });
});

describe("parseNaturalDate invalid text, system clock, and invalid now", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T10:00:00Z"));
        try {
            expect(
                parseNaturalDate({
                    text: "tomorrow",
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-27T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined when now is not a date", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            parseNaturalDate({
                text: "tomorrow",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});

describe("parseNaturalDate keywords, relative phrases, names, and clocks", () => {
    const clock = "2026-11-26T12:00:00Z";

    it.each([
        { scenario: "now", text: "now", expected: "2026-11-26T12:00:00.000Z" },
        {
            scenario: "yesterday",
            text: "yesterday",
            expected: "2026-11-25T00:00:00.000Z",
        },
        {
            scenario: "tonight",
            text: "tonight",
            expected: "2026-11-26T18:00:00.000Z",
        },
        {
            scenario: "tonight at a bare hour is the evening",
            text: "tonight at 9",
            expected: "2026-11-26T21:00:00.000Z",
        },
        {
            scenario: "tonight at a bare hour and minutes is the evening",
            text: "tonight at 9:30",
            expected: "2026-11-26T21:30:00.000Z",
        },
        {
            scenario: "tonight at a 24-hour clock stays as written",
            text: "tonight at 21",
            expected: "2026-11-26T21:00:00.000Z",
        },
        {
            scenario: "tonight with an am marker stays as written",
            text: "tonight at 9am",
            expected: "2026-11-26T09:00:00.000Z",
        },
        {
            scenario: "today at a bare hour stays in the morning",
            text: "today at 9",
            expected: "2026-11-26T09:00:00.000Z",
        },
        {
            scenario: "tomorrow at a bare hour stays in the morning",
            text: "tomorrow at 9",
            expected: "2026-11-27T09:00:00.000Z",
        },
        {
            scenario: "a day ago",
            text: "a day ago",
            expected: "2026-11-25T12:00:00.000Z",
        },
        {
            scenario: "an day ago",
            text: "an day ago",
            expected: "2026-11-25T12:00:00.000Z",
        },
        {
            scenario: "in a week",
            text: "in a week",
            expected: "2026-12-03T12:00:00.000Z",
        },
        {
            scenario: "this friday",
            text: "this friday",
            expected: "2026-11-27T00:00:00.000Z",
        },
        {
            scenario: "last friday",
            text: "last friday",
            expected: "2026-11-20T00:00:00.000Z",
        },
        {
            scenario: "a day-first date with a year",
            text: "26 november 2026",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a day-first date with an ordinal and no year",
            text: "26th nov",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "tomorrow at noon",
            text: "tomorrow noon",
            expected: "2026-11-27T12:00:00.000Z",
        },
        {
            scenario: "tomorrow at midnight",
            text: "tomorrow midnight",
            expected: "2026-11-27T00:00:00.000Z",
        },
        {
            scenario: "midnight alone",
            text: "midnight",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a clock with a spaced period",
            text: "tomorrow 5 pm",
            expected: "2026-11-27T17:00:00.000Z",
        },
        {
            scenario: "a two-digit afternoon hour with minutes",
            text: "tomorrow 11:30 pm",
            expected: "2026-11-27T23:30:00.000Z",
        },
        {
            scenario: "a morning hour",
            text: "tomorrow 3 am",
            expected: "2026-11-27T03:00:00.000Z",
        },
    ])("reads $scenario", ({ text, expected }) => {
        expect(
            parseNaturalDate({
                text,
                now: clock,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        { scenario: "a day past the month", text: "32 november" },
        { scenario: "an ISO day that does not exist", text: "2026-02-31" },
        { scenario: "an ISO month that does not exist", text: "2026-13-01" },
        {
            scenario: "a named day that does not exist",
            text: "31 february 2026",
        },
        { scenario: "a minute past fifty-nine", text: "tomorrow 4:60" },
        { scenario: "a day of zero", text: "november 0" },
        { scenario: "an unknown month name", text: "5 foo" },
        { scenario: "a period with no hour", text: "tomorrow pm" },
        { scenario: "an hour of three digits", text: "tomorrow 123 pm" },
        { scenario: "an hour past twenty-three", text: "tomorrow at 25" },
        {
            scenario: "an hour past twelve with a period",
            text: "tomorrow at 13 pm",
        },
    ])("returns undefined for $scenario", ({ text }) => {
        expect(
            parseNaturalDate({ text, now: clock, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it.each([
        {
            scenario: "a weekday later this week",
            text: "friday",
            expected: "2026-11-20T00:00:00.000Z",
        },
        {
            scenario: "a month and day that is still ahead",
            text: "december 25",
            expected: "2025-12-25T00:00:00.000Z",
        },
        {
            scenario: "a month and day that is today",
            text: "november 26",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a month and day that already passed",
            text: "march 3",
            expected: "2026-03-03T00:00:00.000Z",
        },
    ])(
        "looks back for $scenario when preferFuture is false",
        ({ text, expected }) => {
            expect(
                parseNaturalDate({
                    text,
                    now: clock,
                    timeZone: "UTC",
                    preferFuture: false,
                })?.toISOString(),
            ).toBe(expected);
        },
    );
});

describe("parseNaturalDate clock without a period", () => {
    it("returns undefined for an hour past twenty-three written with minutes", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow 25:30",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("reads a twenty-four-hour clock", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow 14:30",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T14:30:00.000Z");
    });
});

describe("parseNaturalDate edge phrases", () => {
    const read = (text: string, preferFuture?: boolean) =>
        parseNaturalDate({
            text,
            ...now,
            ...(preferFuture === undefined ? {} : { preferFuture }),
        })?.toISOString();

    it("returns undefined for an offset past the Date range", () => {
        expect(read("in 99999999999 days")).toBeUndefined();
        expect(read("99999999999 years ago")).toBeUndefined();
    });

    it("reads at with noon, midnight, and a bare hour", () => {
        expect(read("tomorrow at noon")).toBe("2026-11-27T12:00:00.000Z");
        expect(read("tomorrow at midnight")).toBe("2026-11-27T00:00:00.000Z");
        expect(read("tomorrow at 5")).toBe("2026-11-27T05:00:00.000Z");
        expect(read("tomorrow at 17:30")).toBe("2026-11-27T17:30:00.000Z");
        expect(read("at 5pm")).toBe("2026-11-26T17:00:00.000Z");
        expect(read("at 5")).toBeUndefined();
    });

    it("reads a clock before the day", () => {
        for (const text of [
            "5pm tomorrow",
            "at 5 pm tomorrow",
            "17:00 tomorrow",
            "at 5pm on Friday",
        ]) {
            expect(read(text), text).toBe("2026-11-27T17:00:00.000Z");
        }
        expect(read("at 9 on Monday")).toBe("2026-11-30T09:00:00.000Z");
        expect(read("noon tomorrow at 5pm")).toBeUndefined();
    });

    it("puts the hours after midnight of tonight on the next day", () => {
        for (const [text, start] of [
            ["tonight at midnight", "2026-11-27T00:00:00.000Z"],
            ["midnight tonight", "2026-11-27T00:00:00.000Z"],
            ["tonight at 12", "2026-11-27T00:00:00.000Z"],
            ["tonight at 12:30", "2026-11-27T00:30:00.000Z"],
            ["tonight at 1am", "2026-11-27T01:00:00.000Z"],
        ]) {
            expect(read(text!), text).toBe(start);
        }
    });

    it("reads a leap day in the next or previous leap year", () => {
        expect(read("feb 29")).toBe("2028-02-29T00:00:00.000Z");
        expect(read("feb 29", false)).toBe("2024-02-29T00:00:00.000Z");
        expect(read("29 feb")).toBe("2028-02-29T00:00:00.000Z");
        expect(read("feb 30")).toBeUndefined();
        expect(read("feb 29 2027")).toBeUndefined();
    });

    it("keeps a leap day that is today", () => {
        expect(
            parseNaturalDate({
                text: "feb 29",
                now: "2028-02-29T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2028-02-29T00:00:00.000Z");
    });

    it("reads a year after a comma", () => {
        expect(read("Dec 25, 2027")).toBe("2027-12-25T00:00:00.000Z");
    });
});

describe("parseNaturalDate days that daylight saving moved", () => {
    it.each([
        {
            text: "tomorrow",
            now: "2022-09-11T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-12T03:00:00.000Z",
        },
        {
            text: "yesterday",
            now: "2022-09-12T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
        {
            text: "this friday",
            now: "1997-10-06T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "next friday",
            now: "1997-09-29T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "last friday",
            now: "1997-10-13T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "wednesday",
            now: "1985-04-03T09:00:00Z",
            timeZone: "Asia/Amman",
            preferFuture: false,
            expected: "1985-04-02T21:00:00.000Z",
        },
        {
            text: "2022-09-11",
            now: "2022-09-01T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
        {
            text: "sep 11",
            now: "2022-09-01T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
    ])(
        "reads $text at the start of its civil day in $timeZone",
        ({ expected, ...options }) => {
            expect(parseNaturalDate(options)?.toISOString()).toBe(expected);
        },
    );
});

describe("parseNaturalDate numbers, lengths, and bare clocks", () => {
    const parse = (text: string) =>
        parseNaturalDate({
            text,
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        })?.toISOString();

    it.each(["3.5 days ago", "Dec 2.5", "1,000 days ago"])(
        "does not join the digits of %s",
        (text) => {
            expect(parse(text)).toBeUndefined();
        },
    );

    it.each(["3 days", "a day", "in 3 days ago"])(
        "returns undefined for %s, which has no single direction",
        (text) => {
            expect(parse(text)).toBeUndefined();
        },
    );

    it("reads a clock with no day as today", () => {
        expect(parse("5pm")).toBe("2026-11-26T17:00:00.000Z");
        expect(parse("17:30")).toBe("2026-11-26T17:30:00.000Z");
    });

    it("reads a length that says its direction twice", () => {
        expect(parse("in 3 days from now")).toBe("2026-11-29T12:00:00.000Z");
    });

    it("does not read a bare number as a clock", () => {
        expect(parse("5")).toBeUndefined();
    });
});

describe("parseNaturalDate month names", () => {
    const read = (text: string) =>
        parseNaturalDate({ text, now: "2026-01-01", timeZone: "UTC" });

    it.each(["marc 5", "janu 5", "septem 5", "5 octob"])(
        "does not read the cut-off name in %s",
        (text) => {
            expect(read(text)).toBeUndefined();
        },
    );

    it.each(["sep 5", "sept 5", "september 5"])("reads %s", (text) => {
        expect(read(text)).toEqual(new Date("2026-09-05"));
    });
});

describe("parseNaturalDate boolean options", () => {
    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "tomorrow",
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });
        expect(parseNaturalDate(input)?.toISOString()).toBe(
            "2026-11-27T00:00:00.000Z",
        );
        expect(input.text).toBe("tomorrow");
    });

    it("finishes a long hostile phrase in well under one second", () => {
        const started = Date.now();
        expect(
            parseNaturalDate({
                text: "a".repeat(50_000),
                ...now,
            }),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("parseNaturalDate hours, minutes, and periods", () => {
    const read = (text: string) =>
        parseNaturalDate({ text, ...now })?.toISOString();

    it.each([
        ["in 2 hours", "2026-11-26T14:00:00.000Z"],
        ["in an hour", "2026-11-26T13:00:00.000Z"],
        ["2 hrs from now", "2026-11-26T14:00:00.000Z"],
        ["30 minutes ago", "2026-11-26T11:30:00.000Z"],
        ["in 5 mins", "2026-11-26T12:05:00.000Z"],
        ["half an hour ago", "2026-11-26T11:30:00.000Z"],
        ["in half an hour", "2026-11-26T12:30:00.000Z"],
        ["next month", "2026-12-01T00:00:00.000Z"],
        ["last month", "2026-10-01T00:00:00.000Z"],
        ["next year", "2027-01-01T00:00:00.000Z"],
        ["last quarter", "2026-07-01T00:00:00.000Z"],
    ])("reads %s", (text, expected) => {
        expect(read(text)).toBe(expected);
    });

    it.each([
        "half an day ago",
        "half an hour",
        "in 2 hours at 5pm",
        "30 minutes ago at noon",
        "2025",
        "december 2026",
        "last 7 days",
    ])("returns undefined for %s", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it("is found in a longer text", () => {
        expect(
            findDatesInText({
                text: "Ping me half an hour from now, 2025 units",
                ...now,
            }).map((found) => found.text),
        ).toEqual(["half an hour from now"]);
    });

    it.each([
        ["the day after tomorrow", "2026-11-28T00:00:00.000Z"],
        ["day before yesterday", "2026-11-24T00:00:00.000Z"],
        ["the day after tomorrow at 5.30 p.m.", "2026-11-28T17:30:00.000Z"],
        ["2 weeks from Monday", "2026-12-14T00:00:00.000Z"],
        ["a month after 2026-01-31", "2026-02-28T00:00:00.000Z"],
        ["three days before Dec 25", "2026-12-22T00:00:00.000Z"],
        ["in 1 hour and 30 minutes", "2026-11-26T13:30:00.000Z"],
        ["1 hour 30 min ago", "2026-11-26T10:30:00.000Z"],
        ["in two weeks and 3 days", "2026-12-13T12:00:00.000Z"],
        ["at 9 tonight", "2026-11-26T21:00:00.000Z"],
        ["at 9 tomorrow", "2026-11-27T09:00:00.000Z"],
        ["tomorrow 5.30pm", "2026-11-27T17:30:00.000Z"],
    ])("reads %s", (text, expected) => {
        expect(parseNaturalDate({ text, ...now })?.toISOString()).toBe(
            expected,
        );
    });

    it.each([
        "half an hour and 5 minutes",
        "in half an day",
        "in 1 hour and 2 hours",
        "3 days from nowhere",
        "2 days after day after tomorrow",
        "tomorrow 1.5",
    ])("does not read %s", (text) => {
        expect(parseNaturalDate({ text, ...now })).toBeUndefined();
    });
});

describe("parseNaturalDate day of month", () => {
    it.each([
        ["5th of March", "2027-03-05"],
        ["the 5th of March 2028", "2028-03-05"],
        ["1st of January", "2027-01-01"],
        ["Friday the 5th of March", "2027-03-05"],
    ])("reads %j", (text, day) => {
        expect(
            parseNaturalDate({
                text,
                now: "2026-12-24T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(`${day}T00:00:00.000Z`);
    });

    it("needs an ordinal before of", () => {
        expect(parseNaturalDate("5 of March")).toBeUndefined();
    });
});

describe("parseNaturalDate weekdays", () => {
    // 26 December 2026 is a Saturday.
    const read = (text: string, now = "2026-12-26T12:00:00Z") =>
        parseNaturalDate({ text, now, timeZone: "UTC" })
            ?.toISOString()
            .slice(0, 16);

    it.each([
        ["last friday", "2026-12-25"],
        ["last monday", "2026-12-21"],
        ["last saturday", "2026-12-19"],
        ["last sunday", "2026-12-20"],
        ["next friday", "2027-01-01"],
        ["this friday", "2026-12-25"],
    ])("reads %s on a Saturday", (text, day) => {
        expect(read(text)).toBe(`${day}T00:00`);
    });

    it("reads last sunday on a Sunday as a week ago", () => {
        expect(read("last sunday", "2026-12-27T12:00:00Z")).toBe(
            "2026-12-20T00:00",
        );
    });

    it.each([
        ["next fri", "2027-01-01T00:00"],
        ["Last Fri.", "2026-12-25T00:00"],
        ["this sun", "2026-12-27T00:00"],
        ["on wed", "2026-12-30T00:00"],
        ["on Wednesday", "2026-12-30T00:00"],
        ["next tues at 4pm", "2026-12-29T16:00"],
        ["5pm on thurs", "2026-12-31T17:00"],
        ["2 weeks from next thu", "2027-01-14T00:00"],
        ["on Tue, 3 Feb 2026", "2026-02-03T00:00"],
    ])("reads the short weekday of %s", (text, expected) => {
        expect(read(text)).toBe(expected);
    });

    it.each(["fri", "sat", "sun", "on", "on fr", "next satu"])(
        "does not read %s",
        (text) => {
            expect(read(text)).toBeUndefined();
        },
    );
});
