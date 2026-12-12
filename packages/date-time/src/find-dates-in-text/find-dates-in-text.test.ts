import { describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { findDatesInText } from "../natural-language.js";

const now = "2026-11-26T12:00:00Z";

fc.configureGlobal({ seed: 20_261_212 });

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

    it("returns an empty list for prose without a date and rejects a non-string", () => {
        expect(
            findDatesInText({ text: "no dates here", now, timeZone: "UTC" }),
        ).toEqual([]);
        expect(() => findDatesInText({ text: 1 as unknown as string })).toThrow(
            TypeError,
        );
        expect(() => findDatesInText({ text: 1 as unknown as string })).toThrow(
            'findDatesInText: expected "text" to be a string, but received 1.',
        );
        expect(
            findDatesInText({ text: "tomorrow", now: "nope", timeZone: "UTC" }),
        ).toEqual([]);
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
            "tomorrow",
            "at 5pm",
            "at noon",
            "Dec 25, 2027",
            "next week",
            "next weekend",
            "now",
            "nowhere",
            "2 apples",
            "last friday",
            "  ",
            "!",
            "in 3 days",
        ];
        fc.assert(
            fc.property(
                fc.array(fc.constantFrom(...pieces), { maxLength: 6 }),
                fc.constantFrom(" ", "  ", ", ", ". "),
                (chosen, separator) => {
                    const text = chosen.join(separator);
                    for (const item of findDatesInText({
                        text,
                        now,
                        timeZone: "UTC",
                    })) {
                        expect(
                            text.slice(
                                item.index,
                                item.index + item.text.length,
                            ),
                        ).toBe(item.text);
                        expect(item.text).toBe(item.text.trim());
                    }
                },
            ),
        );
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
