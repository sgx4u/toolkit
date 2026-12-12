import { describe, expect, it, vi } from "vitest";
import { parseNaturalDateRange } from "../natural-language.js";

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
    });

    it("throws TypeError when the text is not a string", () => {
        expect(() =>
            parseNaturalDateRange({ text: 1 as unknown as string, ...now }),
        ).toThrow(TypeError);
        expect(() =>
            parseNaturalDateRange({ text: null as unknown as string, ...now }),
        ).toThrow(
            'parseNaturalDateRange: expected "text" to be a string, but received null.',
        );
        expect(() =>
            parseNaturalDateRange({
                text: "next week",
                ...{ timeZone: "Mars/Base" },
            }),
        ).toThrow(RangeError);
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
