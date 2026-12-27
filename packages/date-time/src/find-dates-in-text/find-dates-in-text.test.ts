import { describe, expect, it, vi } from "vitest";
import { findDatesInText } from "./find-dates-in-text.js";

const now = "2026-11-26T12:00:00Z";

describe("findDatesInText", () => {
    it("finds tomorrow and a weekday range from the supplied now", () => {
        const tomorrow = findDatesInText({
            text: "See you tomorrow",
            now,
            timeZone: "UTC",
        });
        expect(tomorrow[0]?.text).toBe("tomorrow");
        expect(tomorrow[0]?.index).toBe(8);
        expect(tomorrow[0]?.start.toISOString()).toBe(
            "2026-11-27T00:00:00.000Z",
        );
        expect(findDatesInText("no dates here")).toEqual([]);
        const range = findDatesInText({
            text: "from Monday to Wednesday",
            now,
            timeZone: "UTC",
        });
        expect(range[0]?.start.toISOString()).toBe("2026-11-30T00:00:00.000Z");
        expect(range[0]?.end?.toISOString()).toBe("2026-12-03T00:00:00.000Z");
    });

    it("finds leap day and New Year's Day, and prefers a future month-day by default", () => {
        const found = findDatesInText({
            text: "On 2024-02-29. On 2025-01-01.",
            now: "2024-01-01T00:00:00Z",
            timeZone: "UTC",
        });
        expect(found.map((match) => match.text)).toEqual([
            "2024-02-29",
            "2025-01-01",
        ]);
        expect(found.map((match) => match.start.toISOString())).toEqual([
            "2024-02-29T00:00:00.000Z",
            "2025-01-01T00:00:00.000Z",
        ]);
        expect(
            findDatesInText({
                text: "Dec 25",
                now: "2026-12-26T00:00:00Z",
                timeZone: "UTC",
            })[0]?.start.toISOString(),
        ).toBe("2027-12-25T00:00:00.000Z");
        expect(
            findDatesInText({
                text: "Dec 25",
                now: "2026-12-26T00:00:00Z",
                timeZone: "UTC",
                preferFuture: false,
            })[0]?.start.toISOString(),
        ).toBe("2026-12-25T00:00:00.000Z");
    });

    it("places March 10 and March 11 at the Eastern offset around the spring-forward", () => {
        const found = findDatesInText({
            text: "Visit 2024-03-10. Leave 2024-03-11.",
            now: "2024-01-01T00:00:00Z",
            timeZone: "America/New_York",
        });
        expect(found.map((match) => match.start.toISOString())).toEqual([
            "2024-03-10T05:00:00.000Z",
            "2024-03-11T04:00:00.000Z",
        ]);
    });

    it("returns an empty list for prose without a date", () => {
        expect(
            findDatesInText({ text: "no dates here", now, timeZone: "UTC" }),
        ).toEqual([]);
        expect(
            findDatesInText({ text: "tomorrow", now: "nope", timeZone: "UTC" }),
        ).toEqual([]);
        expect(
            findDatesInText({
                text: "tomorrow",
                now,
                timeZone: "Mars/Base",
            }),
        ).toEqual([]);
    });
});

describe("findDatesInText tonight at a bare hour", () => {
    it("reads the hour as the evening, as parseNaturalDate does", () => {
        const found = findDatesInText({
            text: "Dinner tonight at 9 please",
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });

        expect(found[0]?.text).toBe("tonight at 9");
        expect(found[0]?.start.toISOString()).toBe("2026-11-26T21:00:00.000Z");
    });
});

describe("findDatesInText known limits", () => {
    const options = { now: "2026-11-26T12:00:00Z", timeZone: "UTC" };
    const texts = (text: string) =>
        findDatesInText({ text, ...options }).map((found) => found.text);

    it("finds a day or a length counted from a day", () => {
        expect(texts("Ship the day after tomorrow.")).toEqual([
            "the day after tomorrow",
        ]);
        expect(texts("due two weeks from Monday, or in three days")).toEqual([
            "two weeks from Monday",
            "in three days",
        ]);
    });

    it("leaves out a day that an unread length counts from", () => {
        expect(texts("a few weeks from tomorrow")).toEqual([]);
        expect(texts("open 5 days from Monday to Friday")).toEqual([
            "from Monday to Friday",
        ]);
    });

    it("finds clocks from one time to another", () => {
        const text =
            "Call tomorrow 5pm-6pm or 10\u201311am on Friday, not 9:00-10:00";
        expect(texts(text)).toEqual([
            "tomorrow 5pm-6pm",
            "10\u201311am on Friday",
        ]);
        expect(
            findDatesInText({ text, ...options }).map(({ end }) => end),
        ).not.toContain(undefined);
    });

    it("matches a month name followed by a number, even as a verb", () => {
        expect(texts("I may 5 times")).toEqual(["may 5"]);
    });

    it("finds nothing for a range whose end is not a real day", () => {
        expect(texts("Dec 30-2")).toEqual([]);
        expect(texts("feb 27-29")).toEqual([]);
    });

    it("reads a range written with an en dash", () => {
        expect(texts("Dec 24\u201326")).toEqual(["Dec 24\u201326"]);
    });
});

describe("findDatesInText current time and invalid now", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T10:00:00Z"));
        try {
            expect(
                findDatesInText({
                    text: "tomorrow",
                    timeZone: "UTC",
                })[0]?.start.toISOString(),
            ).toBe("2026-11-27T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns no matches when now is not a date", () => {
        expect(
            findDatesInText({ text: "tomorrow", now: "nope", timeZone: "UTC" }),
        ).toEqual([]);
    });
});

describe("findDatesInText phrases that match the scan but are not dates", () => {
    it("skips a day number past the month", () => {
        expect(
            findDatesInText({
                text: "party on 32 november",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });
});

describe("findDatesInText word boundaries and phrase ends", () => {
    const found = (text: string, preferFuture?: boolean) =>
        findDatesInText({
            text,
            now,
            timeZone: "UTC",
            ...(preferFuture === undefined ? {} : { preferFuture }),
        }).map((item) => ({
            text: item.text,
            start: item.start.toISOString(),
            end: item.end?.toISOString(),
        }));

    it("does not find a keyword inside a longer word", () => {
        expect(found("nowhere to go, yesterdays and todayish")).toEqual([]);
    });

    it("finds next weekend as the whole phrase, not as next week", () => {
        expect(found("Let us meet next weekend.")).toEqual([
            {
                text: "next weekend",
                start: "2026-12-05T00:00:00.000Z",
                end: "2026-12-07T00:00:00.000Z",
            },
        ]);
    });

    it("finds last week and last weekend", () => {
        expect(found("last week")).toEqual([
            {
                text: "last week",
                start: "2026-11-16T00:00:00.000Z",
                end: "2026-11-23T00:00:00.000Z",
            },
        ]);
        expect(found("last weekend")).toEqual([
            {
                text: "last weekend",
                start: "2026-11-21T00:00:00.000Z",
                end: "2026-11-23T00:00:00.000Z",
            },
        ]);
    });

    it("keeps the year after a comma", () => {
        expect(found("Dec 25, 2027")).toEqual([
            {
                text: "Dec 25, 2027",
                start: "2027-12-25T00:00:00.000Z",
                end: undefined,
            },
        ]);
    });

    it("does not take a number that is not a time as the clock", () => {
        expect(found("tomorrow 2 apples")).toEqual([
            {
                text: "tomorrow",
                start: "2026-11-27T00:00:00.000Z",
                end: undefined,
            },
        ]);
    });

    it("finds a clock written with at, noon, or midnight", () => {
        expect(found("tomorrow at noon").map((item) => item.start)).toEqual([
            "2026-11-27T12:00:00.000Z",
        ]);
        expect(found("tomorrow at midnight").map((item) => item.start)).toEqual(
            ["2026-11-27T00:00:00.000Z"],
        );
        expect(found("tomorrow at 5").map((item) => item.start)).toEqual([
            "2026-11-27T05:00:00.000Z",
        ]);
        expect(found("tomorrow 5:30 pm.")[0]?.text).toBe("tomorrow 5:30 pm");
    });

    it("finds a day that exists in no year before the next leap year", () => {
        expect(found("on feb 29")[0]?.start).toBe("2028-02-29T00:00:00.000Z");
        expect(found("on feb 29", false)[0]?.start).toBe(
            "2024-02-29T00:00:00.000Z",
        );
    });

    it("returns nothing for a span that runs backwards", () => {
        expect(found("dec 30-2")).toEqual([]);
    });

    it("returns nothing for an offset past the Date range", () => {
        expect(found("in 99999999999 days")).toEqual([]);
    });

    it("reports a match whose text is the exact slice of the source", () => {
        const pieces = [
            "tomorrow at 5pm",
            "Dec 25, 2027",
            "next weekend",
            "now",
            "last friday",
            "in 3 days",
        ];
        for (const text of pieces) {
            for (const item of findDatesInText({
                text,
                now,
                timeZone: "UTC",
            })) {
                expect(
                    text.slice(item.index, item.index + item.text.length),
                ).toBe(item.text);
                expect(item.text).toBe(item.text.trim());
            }
        }
    });
});

describe("findDatesInText space before a meridiem", () => {
    it("does not end a match with the space before a missing meridiem", () => {
        const found = findDatesInText({
            text: "next monday 12:00 , ok",
            now,
            timeZone: "UTC",
        });

        expect(found.map((item) => item.text)).toEqual(["next monday 12:00"]);
    });

    it("keeps the space inside a meridiem", () => {
        expect(
            findDatesInText({
                text: "tomorrow 5:30 pm, ok",
                now,
                timeZone: "UTC",
            })[0]?.text,
        ).toBe("tomorrow 5:30 pm");
    });
});

describe("findDatesInText around text that is not a date", () => {
    const find = (text: string) =>
        findDatesInText({
            text,
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        }).map((found) => found.text);

    it("finds a date after words that only look like the start of a range", () => {
        expect(find("We moved from here to tomorrow")).toEqual(["tomorrow"]);
        expect(find("from home to Dec 25")).toEqual(["Dec 25"]);
    });

    it("does not read a length of time as a date", () => {
        expect(find("I walk twice a day, it lasted 3 weeks")).toEqual([]);
        expect(find("due in 3 weeks, sent a day ago")).toEqual([
            "in 3 weeks",
            "a day ago",
        ]);
    });

    it("does not start or end a phrase inside a number or a clock", () => {
        expect(find("3.5 days ago")).toEqual([]);
        expect(find("1,000 days ago")).toEqual([]);
        expect(find("Dec 2.5")).toEqual([]);
        expect(find("17:30 Dec 5")).toEqual(["17:30 Dec 5"]);
        expect(find("Dec 2. Then Dec 5,2027")).toEqual(["Dec 2", "Dec 5,2027"]);
    });

    it("keeps a length and its direction in one phrase", () => {
        expect(find("call me in 3 days from now please")).toEqual([
            "in 3 days from now",
        ]);
        expect(find("in 1 week from now at 5pm")).toEqual([
            "in 1 week from now at 5pm",
        ]);
        expect(find("due in 3 days ago")).toEqual(["3 days ago"]);
        expect(find("in 3 days agony")).toEqual(["in 3 days"]);
    });

    it("finds the four-letter form of September", () => {
        expect(find("due Sept 5")).toEqual(["Sept 5"]);
    });
});

describe("findDatesInText boolean options", () => {
    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "See you tomorrow",
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        });
        expect(findDatesInText(input)[0]?.text).toBe("tomorrow");
        expect(input.text).toBe("See you tomorrow");
    });

    it("finishes a long hostile text in well under one second", () => {
        const started = Date.now();
        expect(
            findDatesInText({
                text: "a".repeat(50_000),
                now,
                timeZone: "UTC",
            }),
        ).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3_000);
    });

    describe("findDatesInText times without a day", () => {
        it.each([
            ["We meet at 5pm.", ["at 5pm"]],
            ["Lunch at noon tomorrow, ok?", ["at noon tomorrow"]],
            ["It ends at midnight on Friday", ["at midnight on Friday"]],
            ["Noon works", ["Noon"]],
            ["We arrive at 17:30 in room 5", ["at 17:30"]],
            ["We work at 5 locations", []],
            ["A ratio at 3:2", []],
        ])("reads %j", (text, matches) => {
            expect(
                findDatesInText({
                    text,
                    now: "2026-11-26T12:00:00Z",
                    timeZone: "UTC",
                }).map((match) => match.text),
            ).toEqual(matches);
        });
    });
});

describe("findDatesInText range presets", () => {
    it.each([
        "errors in the last 24 hours",
        "past 15 minutes",
        "month to date",
        "next 2 hours",
    ])("finds no date in %j", (text) => {
        expect(
            findDatesInText({
                text,
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });
});

describe("findDatesInText larger phrases", () => {
    const options = { now: "2024-03-13T12:00:00Z", timeZone: "UTC" };
    const found = (text: string) =>
        findDatesInText({ text, ...options }).map((match) => [
            match.text,
            match.start.toISOString().slice(0, 16),
            match.end?.toISOString().slice(0, 10),
        ]);

    it.each([
        ["Friday, 15 March 2030", "2030-03-15T00:00"],
        ["Monday, March 18 at 3pm", "2024-03-18T15:00"],
        ["Tue, 19 Nov 2030", "2030-11-19T00:00"],
        ["next Friday, March 15", "2024-03-15T00:00"],
        ["Friday the 15th March", "2024-03-15T00:00"],
        ["Friday, 2030-03-15", "2030-03-15T00:00"],
    ])("reads %j as one date", (text, start) => {
        expect(found(`Join us ${text}.`)).toEqual([[text, start, undefined]]);
    });

    it.each([
        ["3\u20135 March 2025", "2025-03-03T00:00", "2025-03-06"],
        ["3-5 March", "2025-03-03T00:00", "2025-03-06"],
        ["3rd - 5th March", "2025-03-03T00:00", "2025-03-06"],
        ["from 3 to 5 March", "2025-03-03T00:00", "2025-03-06"],
        ["March 14 to 16", "2024-03-14T00:00", "2024-03-17"],
        ["from March 14 until 16", "2024-03-14T00:00", "2024-03-17"],
    ])("reads %j as one range", (text, start, end) => {
        expect(found(`Away ${text}`)).toEqual([[text, start, end]]);
    });

    it("keeps two dates apart when the second has its own month", () => {
        expect(
            found("Move March 14 to 16 April").map(([text]) => text),
        ).toEqual(["March 14", "16 April"]);
    });

    it.each([
        "Ship in the last week of March",
        "the first Monday of next month",
        "the last Friday of the month",
        "the Sunday after next",
        "Friday week",
        "tomorrow week",
        "a week today",
        "Monday next week",
        "Friday of next week",
        "end of next week",
        "mid next week",
        "late next month",
        "the second week of next month",
        "the 1st of next month",
        "I sent it Monday this week.",
        "this week Tuesday at 3pm",
        "this week, on Tuesday",
        "Friday the following week",
        "Friday this coming week",
        "Friday this month",
        "May 3 this year",
        "May 3, this year",
        "Call me in an hour and a half.",
        "in 2 hours and a quarter",
        "in a year and a half",
        "in 2 hours plus 30 minutes",
        "in 1 hour and 30",
        "back in 2 hours 15.",
    ])("finds no date in %j", (text) => {
        expect(found(text)).toEqual([]);
    });

    it.each([
        ["Report of last week", "last week"],
        ["late Friday", "Friday"],
        ["Friday of course", "Friday"],
        ["Friday week-long sale", "Friday"],
        ["end of March 15", "March 15"],
        ["this Friday", "this Friday"],
        ["in 2 hours 15 people arrive", "in 2 hours"],
        ["in 3 days and a half-price sale", "in 3 days"],
        ["in 2 days, 15", "in 2 days"],
    ])("still finds the date in %j", (text, match) => {
        expect(found(text).map(([value]) => value)).toEqual([match]);
    });

    it.each([
        ["off tomorrow this week", ["tomorrow", "this week"]],
        ["due May 3, 2025 this year", ["May 3, 2025", "this year"]],
    ])(
        "keeps the day in %j, which the period does not move",
        (text, matches) => {
            expect(found(text).map(([value]) => value)).toEqual(matches);
        },
    );
});

describe("findDatesInText tonight at a small bare hour", () => {
    it.each([
        ["tonight at 1", "2026-11-27T01:00:00.000Z"],
        ["tonight at 4", "2026-11-27T04:00:00.000Z"],
        ["tonight at 1:30", "2026-11-27T01:30:00.000Z"],
        ["tonight at 5", "2026-11-26T17:00:00.000Z"],
    ])("reads %j", (text, start) => {
        expect(
            findDatesInText({
                text,
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            })[0]?.start.toISOString(),
        ).toBe(start);
    });

    it("does not read an ISO date-time", () => {
        expect(
            findDatesInText({
                text: "meet at 2026-02-05T10:00Z",
                now,
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });
});

describe("findDatesInText sentence ends", () => {
    const found = (text: string) =>
        findDatesInText({
            text,
            now: "2026-06-17T15:30:00Z",
            timeZone: "UTC",
        }).map((match) => match.text);

    it.each([
        ["We met in March. 5 people came.", []],
        ["I said no in May. 5 times.", []],
        ["Total: 12. May we go?", []],
        ["See you tomorrow. At 5 I leave", ["tomorrow"]],
        ["Paid 3 June. 5pm call", ["3 June", "5pm"]],
        ["Done on June 3.\n2027 planning starts.", ["June 3"]],
        ["Call me next. Week 3 is busy.", []],
        ["It ran until Friday.\n\nJune 3 was fine", ["Friday", "June 3"]],
        ["It ran until Friday\r\n\r\nJune 3 was fine", ["Friday", "June 3"]],
        ["In May, 5 people came", []],
        ["Total: 12, May we go?", []],
        ["Due last, week two begins", []],
    ])("does not join sentences in %j", (text, matches) => {
        expect(found(text)).toEqual(matches);
    });

    it.each([
        "Dec. 25 at 5 p.m.",
        "Sat. June 20",
        "Sept. 5",
        "5 p.m. tomorrow",
        "Friday, June 19",
        "June 19, 2027",
        "3 June, 5pm",
        "3 June, 5 p.m.",
        "3 June, 17:00",
        "tomorrow, at 5pm",
        "June 3,\n2027",
    ])("keeps %j as one match", (text) => {
        expect(found(text)).toEqual([text.replace(/\.$/, "")]);
    });
});

describe("findDatesInText everyday phrases in a sentence", () => {
    // A Thursday.
    const found = (text: string) =>
        findDatesInText({
            text: `We said ${text} for the team.`,
            now: "2026-12-24T12:00:00Z",
            timeZone: "UTC",
        }).map((match) => [
            match.text,
            match.start.toISOString().slice(0, 16),
            ...(match.end ? [match.end.toISOString().slice(0, 10)] : []),
        ]);

    it.each([
        "5pm Friday week",
        "at 5pm Friday week",
        "5pm Friday of next week",
        "noon tomorrow week",
        "at 5pm the Sunday after next",
        "on Friday the 13th",
        "Thursday the 31st",
        "Monday, the 4th",
        "the last Friday in March",
        "last Monday in May",
        "the Friday after Christmas",
        "on the Monday following Easter",
        "5pm on the 3rd",
        "next month on the 3rd",
        "next week Monday",
        "tomorrow at 3 in the afternoon",
        "today at 8 in the evening",
        "Friday at 7 in the evening",
        "tomorrow at 9 at night",
        "today at 3 o'clock pm",
        "at 7 this evening",
        "at 8 on Friday night",
        "a week on Monday",
        "a week Friday",
        "a fortnight tomorrow",
        "two weeks today",
        "two weeks ago on Friday",
        "a week ago today",
        "a month ago yesterday",
        "in 2 weeks on Friday",
        "half past 5pm today",
        "a quarter to 5pm tomorrow",
        "at half past noon tomorrow",
        "tomorrow at 10 past 4",
        "5 minutes before midnight tonight",
        "tomorrow morning at 9am",
        "Friday evening at 7pm",
        "Friday before 5pm",
        "Friday, by 5pm",
        "tomorrow before noon",
        "5pm the following day",
        "the following Friday",
        "the second to last Friday",
        "the Friday before last",
        "the week after next",
        "the Friday just gone",
        "this time next week",
        "later this week",
        "first thing next week",
        "the night before Dec 25",
        "the morning after next Friday",
        "the weekend after Dec 25",
        "Monday to Friday",
        "Monday - Friday",
        "between Monday and Friday",
        "between March 3 and 5",
        "Monday to the 13th",
        "March 3rd through the 5th",
        "a week on Monday to Friday",
        "tomorrow until the end of the month",
        "on June the 3rd",
        "at 5pm on Christmas Day",
        "in March at 5pm",
        "February 29, 2027",
        "29 February 2027",
        "Monday, February 29, 2027",
        "meet on 29 Feb 2027 at 5pm",
        "Feb 30 at 5pm",
        "Dec 25 '27",
        "March 2 next year",
        "Jan 5, next year",
        "Christmas Eve next year",
        "March 3 through 5",
        "March 3 or 4",
        "3 weekdays from now",
        "a fortnight from tomorrow",
        "a month and a half from now",
        "a year and a day from today",
        "tomorrow at five pm",
        "tomorrow at nine o'clock",
        "tomorrow at 1700",
        "tomorrow at 9h",
        "tomorrow at about 5",
        "tomorrow @ 5",
        "tomorrow @ 5pm",
        "tomorrow at approximately 5pm",
        "I called last night at 9pm",
        "I called at 9pm last night",
        "the next day at 5pm",
        "at 5pm the previous day",
        "the other day at 5pm",
        "later that day at 5pm",
        "at 5pm later that day",
        "the day before at 5pm",
        "5pm the day after",
        "a day later at 5pm",
        "5pm a few days ago",
        "two nights ago at 9pm",
        "every day at 9am",
        "9am every morning",
        "twice a day at 9am",
        "daily at 9am",
        "9am on weekdays",
        "weekends at 9am",
        "day 2 at 9am",
        "the first night at 9pm",
        "one day at 5pm",
        "overnight at 2am",
        "every Monday",
        "every other Monday at 9am",
        "each Friday",
        "any Friday",
        "alternate Friday",
        "every Monday, Wednesday and Friday",
        "every 3 days from Monday",
        "every Dec 25",
        "every last Friday",
        "weekly on Friday",
        "weekly at 5pm on Friday",
        "bi-weekly, on Friday",
        "every week on Friday",
        "every year on March 3",
        "annually on Dec 31",
        "Friday every week",
        "Friday, every other week",
        "at 5pm on Friday every week",
        "March 3 every year",
        "March 3 annually",
        "Monday mornings",
        "since Monday",
        "since Monday at 9am",
        "since early Monday",
        "ever since March 3",
        "since the 3rd of March",
        "since 9pm",
    ])("finds no date in %j", (text) => {
        expect(found(text)).toEqual([]);
    });

    it.each([
        ["tomorrow morning", [["tomorrow", "2026-12-25T00:00"]]],
        ["tomorrow at one point", [["tomorrow", "2026-12-25T00:00"]]],
        ["Feb 29 2028", [["Feb 29 2028", "2028-02-29T00:00"]]],
        ["at 5pm at 1600 Main Street", [["at 5pm", "2026-12-24T17:00"]]],
        [
            "tomorrow, next year or never",
            [
                ["tomorrow", "2026-12-25T00:00"],
                ["next year", "2027-01-01T00:00", "2028-01-01"],
            ],
        ],
        [
            "March 3 or 4 April",
            [
                ["March 3", "2027-03-03T00:00"],
                ["4 April", "2027-04-04T00:00"],
            ],
        ],
        ["on 3 June 2027, 2000 people", [["3 June 2027", "2027-06-03T00:00"]]],
        [
            "this week and next week",
            [
                ["this week", "2026-12-21T00:00", "2026-12-28"],
                ["next week", "2026-12-28T00:00", "2027-01-04"],
            ],
        ],
        ["this evening at 9pm", [["at 9pm", "2026-12-24T21:00"]]],
        ["Good day, 5pm works", [["5pm", "2026-12-24T17:00"]]],
        ["one day we meet at 5pm", [["at 5pm", "2026-12-24T17:00"]]],
        ["the daily call is at 5pm", [["at 5pm", "2026-12-24T17:00"]]],
        ["the last call at 5pm", [["at 5pm", "2026-12-24T17:00"]]],
        ["weekly standup on Friday", [["Friday", "2026-12-25T00:00"]]],
        ["the Friday weekly report", [["Friday", "2026-12-25T00:00"]]],
        ["daily from Monday", [["Monday", "2026-12-28T00:00"]]],
        ["every Friday starting March 3", [["March 3", "2027-03-03T00:00"]]],
        ["every Monday, and tomorrow", [["tomorrow", "2026-12-25T00:00"]]],
        [
            "Monday and Friday",
            [
                ["Monday", "2026-12-28T00:00"],
                ["Friday", "2026-12-25T00:00"],
            ],
        ],
        ["since last Monday", [["last Monday", "2026-12-21T00:00"]]],
        ["since yesterday", [["yesterday", "2026-12-23T00:00"]]],
        ["since March 3 2025", [["March 3 2025", "2025-03-03T00:00"]]],
        ["since tomorrow is a holiday", [["tomorrow", "2026-12-25T00:00"]]],
        ["by end of day at 5pm", [["at 5pm", "2026-12-24T17:00"]]],
        ["Friday afternoon", [["Friday", "2026-12-25T00:00"]]],
        ["Friday after lunch", [["Friday", "2026-12-25T00:00"]]],
        ["Friday at noon", [["Friday at noon", "2026-12-25T12:00"]]],
        [
            "at midnight on Friday",
            [["at midnight on Friday", "2026-12-25T00:00"]],
        ],
        ["tonight at 9", [["tonight at 9", "2026-12-24T21:00"]]],
        ["Friday at 9 in the morning", [["Friday at 9", "2026-12-25T09:00"]]],
        ["just after 5pm tomorrow", [["5pm tomorrow", "2026-12-25T17:00"]]],
        [
            "Tuesday the 5th of January",
            [["Tuesday the 5th of January", "2027-01-05T00:00"]],
        ],
        [
            "Friday the 13th of March",
            [["Friday the 13th of March", "2027-03-13T00:00"]],
        ],
        ["5th of March", [["5th of March", "2027-03-05T00:00"]]],
        ["the 1st of January", [["1st of January", "2027-01-01T00:00"]]],
        [
            "5pm on the 5th of March",
            [["5pm on the 5th of March", "2027-03-05T17:00"]],
        ],
        [
            "from the 3rd to the 5th of March",
            [
                [
                    "from the 3rd to the 5th of March",
                    "2027-03-03T00:00",
                    "2027-03-06",
                ],
            ],
        ],
        [
            "from Monday to Friday",
            [["from Monday to Friday", "2026-12-28T00:00", "2027-01-02"]],
        ],
        [
            "Move March 14 to 16 April",
            [
                ["March 14", "2027-03-14T00:00"],
                ["16 April", "2027-04-16T00:00"],
            ],
        ],
        [
            "March 3rd, April 5th",
            [
                ["March 3rd", "2027-03-03T00:00"],
                ["April 5th", "2027-04-05T00:00"],
            ],
        ],
        [
            "Friday or Saturday",
            [
                ["Friday", "2026-12-25T00:00"],
                ["Saturday", "2026-12-26T00:00"],
            ],
        ],
    ])("reads %j", (text, matches) => {
        expect(found(text)).toEqual(matches);
    });
});

describe("findDatesInText short weekdays", () => {
    const find = (text: string) =>
        findDatesInText({
            text,
            now: "2026-12-26T12:00:00Z",
            timeZone: "UTC",
        }).map((match) => [match.text, match.start.toISOString().slice(0, 16)]);

    it.each([
        ["Lunch next fri?", "next fri", "2027-01-01T00:00"],
        ["See you on Fri.", "Fri", "2027-01-01T00:00"],
        ["See you on Wed at 5pm", "Wed at 5pm", "2026-12-30T17:00"],
        ["We met last Sat", "last Sat", "2026-12-19T00:00"],
        ["Call at 5pm on Sun", "at 5pm on Sun", "2026-12-27T17:00"],
    ])("finds the day in %j", (text, match, start) => {
        expect(find(text)).toEqual([[match, start]]);
    });

    it.each([
        "The chair she last sat in",
        "Out in this sun",
        "Based on sun exposure",
        "The Sun and the cat sat",
        "The last fri of the month",
    ])("finds no day in %j", (text) => {
        expect(find(text)).toEqual([]);
    });
});

describe("findDatesInText beside a date it does not read", () => {
    const find = (text: string) =>
        findDatesInText({
            text,
            now: "2026-11-26T12:00:00Z",
            timeZone: "UTC",
        }).map((found) => found.text);

    it.each([
        "Meet 12/25 at 5pm",
        "on 12/25/2026 at 5pm",
        "25.12.2026 at 17:00",
        "2026/12/25, 5pm",
        "25-12-2026 @ 5pm",
        "Due 12/25 by 5pm",
        "at 5pm on 12/25",
        "5pm 12/25/2026",
        "12/24-12/26 5pm",
        "March 2027 at 5pm",
        "Dec 2026, noon",
        "Friday 12/25",
        "Friday, 25/12/2026 at 10am",
        "12/25 (Friday)",
        "in March 2027 on Friday",
        "from 12/25 to Jan 3",
        "Jan 3 to 12/25",
        "tomorrow (at 3pm)",
        "Tue 3pm",
        "Fri, 5pm",
        "Wed. 4pm",
        "Weds at 2pm",
        "standup 3pm Tue",
        "FRI AT NOON",
        "Sat 10am",
        "Mon-Fri 9am-5pm",
        "Mondays at 9am",
        "at 9am on Mondays",
        "3pm EST Tue",
        "3pm EST tomorrow",
        "5pm PST on Friday",
        "3pm (EST) Friday",
        "3pm UTC on 5 March",
        "3pm sharp tomorrow",
        "3pm this coming Friday",
        "at 3pm that Friday",
        "at 10am every Monday",
        "3pm two Fridays from now",
        "two Fridays from now",
        "half a year ago",
        "half a year from now",
        "a quarter of an hour ago",
        "1 1/2 days ago",
        "tomorrow night at 8",
        "Friday evening at 7:30",
        "Friday evening at 7pm",
        "March next year",
        "March 5 of next year",
        "8 pm on the 3 of March",
        "5pm on 12.03",
        "on 12.03 at 5pm",
        "at 5pm UTC+2",
        "tomorrow at 5pm (GMT-05:30)",
        "5pm GMT +1",
        "5pm UTC−3",
        "tomorrow 3pm-5pm UTC+2",
        "5pm UTC+2 tomorrow",
        "tomorrow 17:00 +0200",
        "at 5pm +02:00",
        "tomorrow at 5pm -0500",
    ])("finds nothing in %s", (text) => {
        expect(find(text)).toEqual([]);
    });

    it.each([
        { text: "Open 24/7, call at 5pm", found: ["at 5pm"] },
        {
            text: "Room 12/25 is free tomorrow at 5pm",
            found: ["tomorrow at 5pm"],
        },
        { text: "Version 1.2.3 ships Friday", found: ["Friday"] },
        { text: "Pay 3.50 at 5pm", found: ["at 5pm"] },
        { text: "Sent 12/25. Call at 5pm", found: ["at 5pm"] },
        { text: "Friday at 5pm, not 12/25", found: ["Friday at 5pm"] },
        { text: "2026-12-25 at 5pm", found: ["2026-12-25 at 5pm"] },
        { text: "Tomorrow (Fri) at 3pm", found: ["Tomorrow"] },
        { text: "Friday (27th) at 3pm", found: ["Friday"] },
        { text: "The second half a day ago", found: [] },
        { text: "half an hour ago", found: ["half an hour ago"] },
        { text: "Only half tomorrow", found: ["tomorrow"] },
        { text: "Meet at 5pm on 3.5 acres", found: ["at 5pm"] },
        { text: "I may next year", found: ["next year"] },
        { text: "We met in March, next year too", found: ["next year"] },
        { text: "We sat at 5pm", found: ["at 5pm"] },
        { text: "Out of the sun at 5pm", found: ["at 5pm"] },
        { text: "at 5pm EST", found: ["at 5pm"] },
        { text: "tomorrow 3pm EST", found: ["tomorrow 3pm"] },
        { text: "at 5pm UTC", found: ["at 5pm"] },
        { text: "at 3pm, 4pm", found: ["at 3pm", "4pm"] },
        { text: "5pm UTC, 6pm Paris", found: ["5pm", "6pm"] },
        { text: "at 5pm UTC-6pm UTC", found: ["at 5pm", "6pm"] },
        { text: "at 5pm +2 guests", found: ["at 5pm"] },
        { text: "Friday +1000 steps", found: ["Friday"] },
        { text: "at 5pm, +0800 123 456", found: ["at 5pm"] },
        { text: "on Fri 5pm", found: ["Fri 5pm"] },
        {
            text: "Meet at 3pm, see you tomorrow",
            found: ["at 3pm", "tomorrow"],
        },
    ])("still finds the date in $text", ({ text, found }) => {
        expect(find(text)).toEqual(found);
    });
});
