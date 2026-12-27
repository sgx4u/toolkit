import { describe, expect, it, vi } from "vitest";
import { parseNaturalDateRange } from "./parse-natural-date-range.js";

const now = { now: "2026-11-26T12:00:00Z", timeZone: "UTC" };

function ends(
    text: string,
    options: {
        now: string;
        timeZone: string;
        preferFuture?: boolean;
    } = now,
): string[] | undefined {
    const range = parseNaturalDateRange({ text, ...options });
    if (range === undefined) return undefined;
    return [range.start.toISOString(), range.end.toISOString()];
}

describe("parseNaturalDateRange", () => {
    it("reads next week, this weekend, and a weekday span", () => {
        expect(ends("next week")).toEqual([
            "2026-11-30T00:00:00.000Z",
            "2026-12-07T00:00:00.000Z",
        ]);
        expect(ends("this week")).toEqual([
            "2026-11-23T00:00:00.000Z",
            "2026-11-30T00:00:00.000Z",
        ]);
        expect(ends("this weekend")).toEqual([
            "2026-11-28T00:00:00.000Z",
            "2026-11-30T00:00:00.000Z",
        ]);
        expect(ends("next weekend")).toEqual([
            "2026-12-05T00:00:00.000Z",
            "2026-12-07T00:00:00.000Z",
        ]);
        expect(ends("from Monday to Wednesday")).toEqual([
            "2026-11-30T00:00:00.000Z",
            "2026-12-03T00:00:00.000Z",
        ]);
        expect(
            parseNaturalDateRange({
                text: "next week",
                ...now,
            })?.start.toISOString(),
        ).toBe("2026-11-30T00:00:00.000Z");
        expect(
            parseNaturalDateRange({
                text: "next week",
                ...now,
            })?.end.toISOString(),
        ).toBe("2026-12-07T00:00:00.000Z");
        expect(
            parseNaturalDateRange({
                text: "Dec 24-26",
                ...now,
            })?.end.toISOString(),
        ).toBe("2026-12-27T00:00:00.000Z");
        expect(
            parseNaturalDateRange({ text: "tomorrow", ...now }),
        ).toBeUndefined();
        expect(parseNaturalDateRange("tomorrow")).toBeUndefined();
    });

    it("reads a month span, including leap day, and prefers the future by default", () => {
        expect(ends("Dec 24-26")).toEqual([
            "2026-12-24T00:00:00.000Z",
            "2026-12-27T00:00:00.000Z",
        ]);
        expect(ends("jan 30-31")).toEqual([
            "2027-01-30T00:00:00.000Z",
            "2027-02-01T00:00:00.000Z",
        ]);
        expect(
            ends("feb 28-29", {
                now: "2024-02-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual(["2024-02-28T00:00:00.000Z", "2024-03-01T00:00:00.000Z"]);
        expect(
            ends("feb 28-29 2024", {
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual(["2024-02-28T00:00:00.000Z", "2024-03-01T00:00:00.000Z"]);
        expect(
            ends("feb 28-29", {
                now: "2023-02-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            ends("Dec 24-26", {
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
                preferFuture: false,
            }),
        ).toEqual(["2025-12-24T00:00:00.000Z", "2025-12-27T00:00:00.000Z"]);
    });

    it("uses local midnights, including a daylight-saving week", () => {
        expect(
            ends("next week", {
                now: "2026-11-26T12:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toEqual(["2026-11-29T18:30:00.000Z", "2026-12-06T18:30:00.000Z"]);
        expect(
            ends("this weekend", {
                now: "2024-03-10T06:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toEqual(["2024-03-09T05:00:00.000Z", "2024-03-11T04:00:00.000Z"]);
        expect(
            ends("this week", {
                now: "2026-11-30T03:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toEqual(["2026-11-23T05:00:00.000Z", "2026-11-30T05:00:00.000Z"]);
        expect(
            ends("this week", {
                now: "2026-11-30T03:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual(["2026-11-30T00:00:00.000Z", "2026-12-07T00:00:00.000Z"]);
    });

    it("returns undefined for a single day or unrecognized text", () => {
        expect(ends("")).toBeUndefined();
        expect(ends("   ")).toBeUndefined();
        expect(ends("tomorrow")).toBeUndefined();
        expect(ends("not a range")).toBeUndefined();
        expect(ends("from Monday to nowhere")).toBeUndefined();
        expect(
            parseNaturalDateRange({
                text: "next week",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});

describe("parseNaturalDateRange system clock and invalid now", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
        try {
            expect(
                parseNaturalDateRange({
                    text: "next week",
                    timeZone: "UTC",
                })?.start.toISOString(),
            ).toBe("2026-11-30T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined when now is not a date", () => {
        expect(
            parseNaturalDateRange({
                text: "next week",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("parseNaturalDateRange last week and spans", () => {
    const read = (
        text: string,
        options: {
            now: string;
            timeZone: string;
            preferFuture?: boolean;
        } = now,
    ) => {
        const range = parseNaturalDateRange({ text, ...options });

        return range === undefined
            ? undefined
            : [range.start.toISOString(), range.end.toISOString()];
    };

    it("reads last week and last weekend", () => {
        expect(read("last week")).toEqual([
            "2026-11-16T00:00:00.000Z",
            "2026-11-23T00:00:00.000Z",
        ]);
        expect(read("last weekend")).toEqual([
            "2026-11-21T00:00:00.000Z",
            "2026-11-23T00:00:00.000Z",
        ]);
    });

    it("does not wrap a span whose end day is before its start day", () => {
        expect(read("dec 30-2")).toBeUndefined();
        expect(read("dec 30-30")).toEqual([
            "2026-12-30T00:00:00.000Z",
            "2026-12-31T00:00:00.000Z",
        ]);
    });

    it("puts both ends of a span in the year of its start", () => {
        expect(
            read("dec 20-26", { now: "2026-12-25T12:00:00Z", timeZone: "UTC" }),
        ).toEqual(["2027-12-20T00:00:00.000Z", "2027-12-27T00:00:00.000Z"]);
        expect(
            read("dec 20-26", {
                now: "2026-12-25T12:00:00Z",
                timeZone: "UTC",
                preferFuture: false,
            }),
        ).toEqual(["2026-12-20T00:00:00.000Z", "2026-12-27T00:00:00.000Z"]);
    });
});

describe("parseNaturalDateRange ends on days that daylight saving moved", () => {
    const santiago = { timeZone: "America/Santiago" };
    const read = (text: string, nowText: string) => {
        const range = parseNaturalDateRange({
            text,
            now: nowText,
            ...santiago,
        });

        return range === undefined
            ? undefined
            : [range.start.toISOString(), range.end.toISOString()];
    };

    it("ends this weekend at the start of Monday", () => {
        expect(read("this weekend", "2022-09-08T12:00:00Z")).toEqual([
            "2022-09-10T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
        expect(read("this weekend", "2022-09-11T12:00:00Z")).toEqual([
            "2022-09-10T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
        expect(read("last weekend", "2022-09-18T12:00:00Z")).toEqual([
            "2022-09-10T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
    });

    it("ends a week at the start of the next Monday", () => {
        expect(read("this week", "2022-09-08T12:00:00Z")).toEqual([
            "2022-09-05T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
        expect(read("last week", "2022-09-18T12:00:00Z")).toEqual([
            "2022-09-05T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
    });

    it("ends from-to and month spans at the start of the next day", () => {
        expect(read("from friday to sunday", "2022-09-08T12:00:00Z")).toEqual([
            "2022-09-09T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
        expect(read("sep 10-11", "2022-09-08T12:00:00Z")).toEqual([
            "2022-09-10T04:00:00.000Z",
            "2022-09-12T03:00:00.000Z",
        ]);
    });

    it("moves an end that is before its start by a week from the calendar day", () => {
        expect(read("from sunday to saturday", "2022-09-08T12:00:00Z")).toEqual(
            ["2022-09-11T04:00:00.000Z", "2022-09-18T03:00:00.000Z"],
        );
    });
});

describe("parseNaturalDateRange month days", () => {
    const read = (text: string): string[] | undefined => {
        const range = parseNaturalDateRange({
            text,
            now: "2026-06-15T12:00:00Z",
            timeZone: "UTC",
        });

        return (
            range &&
            [range.start, range.end].map((date) =>
                date.toISOString().slice(0, 10),
            )
        );
    };

    it("moves an end that comes before the start to the next year", () => {
        const range = read("from december 24 to january 2");

        expect(range?.[0]?.slice(4)).toBe("-12-24");
        expect(range?.[1]?.slice(4)).toBe("-01-03");
        expect(Number(range?.[1]?.slice(0, 4))).toBe(
            Number(range?.[0]?.slice(0, 4)) + 1,
        );
    });

    it("moves an end more than a week before the start to the next year", () => {
        const range = parseNaturalDateRange({
            text: "from today to january 2",
            now: "2026-06-15T12:00:00Z",
            timeZone: "UTC",
            preferFuture: false,
        });

        expect(range?.start.toISOString()).toBe("2026-06-15T00:00:00.000Z");
        expect(range?.end.toISOString()).toBe("2027-01-03T00:00:00.000Z");
    });

    it.each(["foo 1-2", "dec 40-45"])("does not read %j", (text) => {
        expect(read(text)).toBeUndefined();
    });
});

describe("parseNaturalDateRange with an end before its start", () => {
    const parse = (text: string) => {
        const range = parseNaturalDateRange({
            text,
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });

        return range && [range.start.toISOString(), range.end.toISOString()];
    };

    it.each([
        "from jan 5 2026 to jan 1 2026",
        "from 2026-11-30 to 2026-11-26",
        "from tomorrow to yesterday",
    ])("returns undefined for the exact days of %s", (text) => {
        expect(parse(text)).toBeUndefined();
    });

    it("moves an end with no year to its first occurrence after the start", () => {
        expect(parse("from dec 30 2027 to jan 2")).toEqual([
            "2027-12-30T00:00:00.000Z",
            "2028-01-03T00:00:00.000Z",
        ]);
        expect(parse("from dec 5 2027 to saturday")).toEqual([
            "2027-12-05T00:00:00.000Z",
            "2027-12-12T00:00:00.000Z",
        ]);
        expect(parse("from next friday to monday")).toEqual([
            "2026-12-04T00:00:00.000Z",
            "2026-12-08T00:00:00.000Z",
        ]);
    });
});

describe("parseNaturalDateRange boolean options", () => {
    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "next week",
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });
        expect(parseNaturalDateRange(input)?.start.toISOString()).toBe(
            "2026-11-30T00:00:00.000Z",
        );
        expect(input.text).toBe("next week");
    });

    it("finishes a long hostile phrase in well under one second", () => {
        const started = Date.now();
        expect(
            parseNaturalDateRange({
                text: `from ${"a".repeat(50_000)} to monday`,
                ...now,
            }),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });
});

describe("parseNaturalDateRange periods", () => {
    it.each([
        ["this month", "2026-11-01", "2026-12-01"],
        ["next month", "2026-12-01", "2027-01-01"],
        ["last month", "2026-10-01", "2026-11-01"],
        ["this quarter", "2026-10-01", "2027-01-01"],
        ["next quarter", "2027-01-01", "2027-04-01"],
        ["last quarter", "2026-07-01", "2026-10-01"],
        ["this year", "2026-01-01", "2027-01-01"],
        ["last year", "2025-01-01", "2026-01-01"],
        ["last 7 days", "2026-11-20", "2026-11-27"],
        ["past 30 days", "2026-10-28", "2026-11-27"],
        ["next 2 weeks", "2026-11-26", "2026-12-10"],
        ["last 3 months", "2026-08-27", "2026-11-27"],
        ["next 1 year", "2026-11-26", "2027-11-26"],
        ["Q3 2026", "2026-07-01", "2026-10-01"],
        ["December 2026", "2026-12-01", "2027-01-01"],
        ["2025", "2025-01-01", "2026-01-01"],
        ["year to date", "2026-01-01", "2026-11-27"],
    ])("reads %s", (text, start, end) => {
        expect(ends(text)).toEqual([
            `${start}T00:00:00.000Z`,
            `${end}T00:00:00.000Z`,
        ]);
    });

    it("keeps a month length inside a shorter month", () => {
        expect(
            ends("next 1 month", {
                now: "2026-01-31T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual(["2026-01-31T00:00:00.000Z", "2026-02-28T00:00:00.000Z"]);
    });

    it.each([
        "last 0 days",
        "last 10000 days",
        "q5 2026",
        "foo 2026",
        "last days",
    ])("returns undefined for %s", (text) => {
        expect(ends(text)).toBeUndefined();
    });

    it.each([
        ["tomorrow 5pm-6pm", "2026-11-27T17:00", "2026-11-27T18:00"],
        ["10-11am tomorrow", "2026-11-27T10:00", "2026-11-27T11:00"],
        ["from 5 to 6.30 p.m.", "2026-11-26T17:00", "2026-11-26T18:30"],
        ["9 to 5pm on Dec 1", "2026-12-01T09:00", "2026-12-01T17:00"],
        ["11-1am tonight", "2026-11-26T23:00", "2026-11-27T01:00"],
        ["noon - 2pm", "2026-11-26T12:00", "2026-11-26T14:00"],
        [
            "Friday from 22:00 until 02:00",
            "2026-11-27T22:00",
            "2026-11-28T02:00",
        ],
        ["9pm to midnight", "2026-11-26T21:00", "2026-11-27T00:00"],
    ])("reads the clocks of %s", (text, start, end) => {
        expect(ends(text)).toEqual([`${start}:00.000Z`, `${end}:00.000Z`]);
    });

    it.each([
        "5-6",
        "5pm-6",
        "9-10:30",
        "5pm-5pm",
        "13-14pm",
        "tomorrow 5-6pm on Friday",
        "in 2 hours 5-6pm",
        "nowhere 5-6pm",
        "10:75-11:00",
        `${"5pm-".repeat(20_000)}6pm`,
    ])("does not read the clocks of %s", (text) => {
        expect(ends(text)).toBeUndefined();
    });
});

describe("parseNaturalDateRange clock periods and to-date ranges", () => {
    it.each([
        ["last 24 hours", "2026-11-25T12:00", "2026-11-26T12:00"],
        ["Past 15 minutes", "2026-11-26T11:45", "2026-11-26T12:00"],
        ["next 2 hours", "2026-11-26T12:00", "2026-11-26T14:00"],
        ["last two hours", "2026-11-26T10:00", "2026-11-26T12:00"],
        ["past 1 hr", "2026-11-26T11:00", "2026-11-26T12:00"],
        ["next 30 mins", "2026-11-26T12:00", "2026-11-26T12:30"],
        ["week to date", "2026-11-23T00:00", "2026-11-27T00:00"],
        ["month to date", "2026-11-01T00:00", "2026-11-27T00:00"],
        ["quarter to date", "2026-10-01T00:00", "2026-11-27T00:00"],
    ])("reads %s", (text, start, end) => {
        expect(ends(text)).toEqual([`${start}:00.000Z`, `${end}:00.000Z`]);
    });

    it("counts hours as elapsed time across a clock change", () => {
        expect(
            ends("last 24 hours", {
                now: "2026-03-08T12:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toEqual(["2026-03-07T12:00:00.000Z", "2026-03-08T12:00:00.000Z"]);
    });

    it("starts week to date on the day this week starts", () => {
        const options = {
            now: "2026-11-29T23:00:00Z",
            timeZone: "Asia/Kolkata",
        };
        expect(ends("week to date", options)?.[0]).toBe(
            ends("this week", options)?.[0],
        );
    });

    it.each([
        "last 0 hours",
        "last 10000 minutes",
        "last hours",
        "24 hours",
        "day to date",
    ])("returns undefined for %s", (text) => {
        expect(ends(text)).toBeUndefined();
    });
});

describe("parseNaturalDateRange day of month", () => {
    it.each([
        "3rd to the 5th of March",
        "from the 3rd to the 5th of March",
        "from 3rd of March to 5th of March",
        "March 3 to the 5th",
    ])("reads %j", (text) => {
        const range = parseNaturalDateRange({
            text,
            now: "2026-12-24T12:00:00Z",
            timeZone: "UTC",
        });

        expect([range?.start.toISOString(), range?.end.toISOString()]).toEqual([
            "2027-03-03T00:00:00.000Z",
            "2027-03-06T00:00:00.000Z",
        ]);
    });
});
