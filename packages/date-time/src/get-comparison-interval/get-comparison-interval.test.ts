import { describe, expect, it } from "vitest";
import { getComparisonInterval } from "./get-comparison-interval.js";
import type { GetComparisonIntervalArgumentsType } from "./get-comparison-interval.type.js";

function compare(
    start: string,
    end: string,
    compareTo: GetComparisonIntervalArgumentsType["compareTo"],
    timeZone = "UTC",
): string[] | undefined {
    const result = getComparisonInterval({
        interval: { start, end },
        compareTo,
        timeZone,
    });

    return result && [result.start.toISOString(), result.end.toISOString()];
}

/** The two instants of midnights in UTC. */
function days(start: string, end: string): string[] {
    return [`${start}T00:00:00.000Z`, `${end}T00:00:00.000Z`];
}

describe("getComparisonInterval previousPeriod", () => {
    it.each([
        ["a month", "2026-11-01", "2026-12-01", "2026-10-01", "2026-11-01"],
        ["March", "2026-03-01", "2026-04-01", "2026-02-01", "2026-03-01"],
        ["a quarter", "2026-10-01", "2027-01-01", "2026-07-01", "2026-10-01"],
        ["a year", "2026-01-01", "2027-01-01", "2025-01-01", "2026-01-01"],
        ["two months", "2026-11-01", "2027-01-01", "2026-09-01", "2026-11-01"],
        ["one day", "2026-11-26", "2026-11-27", "2026-11-25", "2026-11-26"],
        ["the 1st", "2026-11-01", "2026-11-02", "2026-10-31", "2026-11-01"],
        ["a week", "2026-11-23", "2026-11-30", "2026-11-16", "2026-11-23"],
        [
            "month to date",
            "2026-11-01",
            "2026-11-27",
            "2026-10-06",
            "2026-11-01",
        ],
        ["mid months", "2026-10-15", "2026-11-15", "2026-09-14", "2026-10-15"],
    ])("steps back from %s", (_name, start, end, first, after) => {
        expect(compare(start, end, "previousPeriod")).toEqual(
            days(first, after),
        );
    });

    it("counts calendar days across a clock change", () => {
        // 8 to 15 March 2026 in New York is one hour short of seven days.
        expect(
            compare(
                "2026-03-08",
                "2026-03-15",
                "previousPeriod",
                "America/New_York",
            ),
        ).toEqual(["2026-03-01T05:00:00.000Z", "2026-03-08T05:00:00.000Z"]);
    });

    it("lands on the first instant of a day whose midnight is skipped", () => {
        expect(
            compare(
                "2024-09-09",
                "2024-09-10",
                "previousPeriod",
                "America/Santiago",
            ),
        ).toEqual(["2024-09-08T04:00:00.000Z", "2024-09-09T03:00:00.000Z"]);
        expect(
            compare(
                "2024-09-08",
                "2024-09-09",
                "previousPeriod",
                "America/Santiago",
            ),
        ).toEqual(["2024-09-07T04:00:00.000Z", "2024-09-08T04:00:00.000Z"]);
    });

    it("moves clock ranges by elapsed time", () => {
        expect(
            compare(
                "2026-11-26T06:00:00Z",
                "2026-11-26T12:00:00Z",
                "previousPeriod",
            ),
        ).toEqual(["2026-11-26T00:00:00.000Z", "2026-11-26T06:00:00.000Z"]);
        expect(
            compare("2026-11-01", "2026-11-26T12:00:00Z", "previousPeriod"),
        ).toEqual(["2026-10-06T12:00:00.000Z", "2026-11-01T00:00:00.000Z"]);
    });

    it("gives undefined when the day before was skipped whole", () => {
        expect(
            compare(
                "2011-12-31",
                "2012-01-01",
                "previousPeriod",
                "Pacific/Apia",
            ),
        ).toBeUndefined();
    });
});

describe("getComparisonInterval previousYear", () => {
    it.each([
        ["a month", "2026-11-01", "2026-12-01", "2025-11-01", "2025-12-01"],
        [
            "leap February",
            "2024-02-01",
            "2024-03-01",
            "2023-02-01",
            "2023-03-01",
        ],
        [
            "to a leap February",
            "2025-02-01",
            "2025-03-01",
            "2024-02-01",
            "2024-03-01",
        ],
        ["29 February", "2024-02-29", "2024-03-01", "2023-02-28", "2023-03-01"],
        [
            "28 February of a leap year",
            "2024-02-28",
            "2024-02-29",
            "2023-02-28",
            "2023-03-01",
        ],
        [
            "through 28 February",
            "2024-02-01",
            "2024-02-29",
            "2023-02-01",
            "2023-03-01",
        ],
    ])("moves %s back a year", (_name, start, end, first, after) => {
        expect(compare(start, end, "previousYear")).toEqual(days(first, after));
    });

    it("keeps the wall clock across different clock changes", () => {
        expect(
            compare(
                "2026-03-08",
                "2026-03-09",
                "previousYear",
                "America/New_York",
            ),
        ).toEqual(["2025-03-08T05:00:00.000Z", "2025-03-09T05:00:00.000Z"]);
    });

    it("moves 29 February with a clock to 28 February", () => {
        expect(
            compare(
                "2024-02-29T01:00:00Z",
                "2024-02-29T05:00:00Z",
                "previousYear",
            ),
        ).toEqual(["2023-02-28T01:00:00.000Z", "2023-02-28T05:00:00.000Z"]);
    });

    it("gives undefined when the moved ends leave nothing between them", () => {
        expect(
            compare(
                "2024-02-28T22:00:00Z",
                "2024-02-29T04:00:00Z",
                "previousYear",
            ),
        ).toBeUndefined();
    });
});

describe("getComparisonInterval unusable values", () => {
    it.each(["previousPeriod", "previousYear"] as const)(
        "gives undefined for %s",
        (compareTo) => {
            expect(compare("2026-11-01", "2026-11-01", compareTo)).toBe(
                undefined,
            );
            expect(compare("2026-11-02", "2026-11-01", compareTo)).toBe(
                undefined,
            );
            expect(compare("nope", "2026-11-01", compareTo)).toBe(undefined);
            expect(
                compare("2026-11-01", "2026-11-02", compareTo, "Mars/Base"),
            ).toBeUndefined();
        },
    );

    it("gives undefined outside the Date range", () => {
        for (const compareTo of ["previousPeriod", "previousYear"] as const) {
            expect(
                getComparisonInterval({
                    interval: { start: -8_640_000_000_000_000, end: 0 },
                    compareTo,
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        }
    });

    it("does not change the input and returns new dates", () => {
        const start = new Date("2026-11-01T00:00:00Z");
        const end = new Date("2026-12-01T00:00:00Z");
        const interval = Object.freeze({ start, end });
        const result = getComparisonInterval(
            Object.freeze({
                interval,
                compareTo: "previousPeriod",
                timeZone: "UTC",
            }),
        );
        expect(result?.end).not.toBe(start);
        expect(start.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    });
});
