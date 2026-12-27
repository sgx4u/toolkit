import { describe, expect, it } from "vitest";
import { listDatesInInterval } from "./list-dates-in-interval.js";

function iso(dates: readonly Date[] | undefined): string[] {
    return (dates ?? []).map((date) => date.toISOString());
}

describe("listDatesInInterval", () => {
    it("steps one day by default and excludes the end", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2026-01-03T00:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"]);
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-01T00:00:00Z"),
                timeZone: "UTC",
            }),
        ).toEqual([]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2026-01-31T00:00:00Z"),
                    end: new Date("2026-02-02T00:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2026-01-31T00:00:00.000Z", "2026-02-01T00:00:00.000Z"]);
    });

    it("matches the documented examples", () => {
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                timeZone: "UTC",
            })?.length,
        ).toBe(2);
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-02T00:00:00Z"),
                step: { hours: 12 },
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-01T12:00:00.000Z"]);
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T10:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                timeZone: "UTC",
                alignToUnit: "day",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-01-02T00:00:00.000Z"]);
    });

    it("includes leap day and the year bounds", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2024-02-28T00:00:00Z"),
                    end: new Date("2024-03-02T00:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            "2024-02-28T00:00:00.000Z",
            "2024-02-29T00:00:00.000Z",
            "2024-03-01T00:00:00.000Z",
        ]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2023-02-27T00:00:00Z"),
                    end: new Date("2023-03-01T00:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2023-02-27T00:00:00.000Z", "2023-02-28T00:00:00.000Z"]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("0000-02-28T00:00:00Z"),
                    end: new Date("0000-03-02T00:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            "0000-02-28T00:00:00.000Z",
            "0000-02-29T00:00:00.000Z",
            "0000-03-01T00:00:00.000Z",
        ]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("9999-12-30T00:00:00Z"),
                    end: new Date("9999-12-31T12:00:00Z"),
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["9999-12-30T00:00:00.000Z", "9999-12-31T00:00:00.000Z"]);
    });

    it("clamps a month step and aligns to a unit", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2024-01-31T00:00:00Z"),
                    end: new Date("2024-04-30T00:00:00Z"),
                    step: { months: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            "2024-01-31T00:00:00.000Z",
            "2024-02-29T00:00:00.000Z",
            "2024-03-31T00:00:00.000Z",
        ]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2026-01-01T00:30:00Z"),
                    end: new Date("2026-01-01T03:00:00Z"),
                    alignToUnit: "hour",
                    step: { hours: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2026-01-01T01:00:00.000Z", "2026-01-01T02:00:00.000Z"]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2026-11-26T00:00:00Z"),
                    end: new Date("2026-12-14T00:00:00Z"),
                    alignToUnit: "week",
                    weekStartsOn: 1,
                    step: { weeks: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2026-11-30T00:00:00.000Z", "2026-12-07T00:00:00.000Z"]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2026-11-26T00:00:00Z"),
                    end: new Date("2026-12-14T00:00:00Z"),
                    alignToUnit: "week",
                    weekStartsOn: 7,
                    step: { weeks: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            "2026-11-29T00:00:00.000Z",
            "2026-12-06T00:00:00.000Z",
            "2026-12-13T00:00:00.000Z",
        ]);
    });

    it("keeps local days across a 23-hour day and a skipped midnight", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2024-03-09T14:00:00Z"),
                    end: new Date("2024-03-11T13:00:00Z"),
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual(["2024-03-09T14:00:00.000Z", "2024-03-10T13:00:00.000Z"]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2024-09-07T04:00:00Z"),
                    end: new Date("2024-09-10T03:00:00Z"),
                    timeZone: "America/Santiago",
                }),
            ),
        ).toEqual([
            "2024-09-07T04:00:00.000Z",
            "2024-09-08T04:00:00.000Z",
            "2024-09-09T03:00:00.000Z",
        ]);
        expect(
            iso(
                listDatesInInterval({
                    start: new Date("2024-03-10T05:00:00Z"),
                    end: new Date("2024-03-10T08:00:00Z"),
                    step: { hours: 1 },
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual([
            "2024-03-10T05:00:00.000Z",
            "2024-03-10T06:00:00.000Z",
            "2024-03-10T07:00:00.000Z",
        ]);
    });

    it("returns undefined when the step does not move forward or the result is too long", () => {
        const interval = {
            start: new Date(0),
            end: new Date(10),
        };

        expect(
            listDatesInInterval({
                ...interval,
                step: { days: 0 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            listDatesInInterval({
                ...interval,
                step: { hours: -1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            listDatesInInterval({
                start: new Date(0),
                end: new Date(100_001),
                step: { milliseconds: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            listDatesInInterval({
                start: new Date("2026-01-02T00:00:00Z"),
                end: new Date("2026-01-01T00:00:00Z"),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-02T00:00:00Z"),
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when the step is not a duration", () => {
        expect(
            listDatesInInterval({
                start: "2026-01-01T00:00:00Z",
                end: "2026-01-03T00:00:00Z",
                step: "nope" as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("keeps a start that already sits on the aligned unit boundary", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: "2026-01-01T00:00:00Z",
                    end: "2026-01-03T00:00:00Z",
                    alignToUnit: "day",
                    timeZone: "UTC",
                }),
            ),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"]);
    });

    it("returns undefined for a null step instead of using the default", () => {
        expect(
            listDatesInInterval({
                start: "2026-11-26T00:00:00Z",
                end: "2026-11-28T00:00:00Z",
                step: null as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("rounds every date to the nearest millisecond", () => {
        const dates = listDatesInInterval({
            start: new Date(0),
            end: new Date(7),
            step: { milliseconds: 1.5 },
            timeZone: "UTC",
        });

        expect(dates?.map((date) => date.getTime())).toEqual([0, 2, 3, 5, 6]);
    });

    it("returns undefined for a step shorter than one millisecond", () => {
        expect(
            listDatesInInterval({
                start: new Date(0),
                end: new Date(10),
                step: { milliseconds: 0.5 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("lists a few thousand days quickly", () => {
        const dates = listDatesInInterval({
            start: new Date(0),
            end: new Date(2_000 * 86_400_000),
            timeZone: "UTC",
        });

        expect(dates).toHaveLength(2_000);
    });

    it("starts at the later pass of a repeated hour", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: "2024-11-03T06:30:00.000Z",
                    end: "2024-11-05T06:30:00.000Z",
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual(["2024-11-03T06:30:00.000Z", "2024-11-04T06:30:00.000Z"]);
    });

    it("lists a date for a skipped day once, not twice", () => {
        expect(
            iso(
                listDatesInInterval({
                    start: "2011-12-29T00:00:00-10:00",
                    end: "2012-01-03T00:00:00+14:00",
                    timeZone: "Pacific/Apia",
                }),
            ),
        ).toEqual([
            "2011-12-29T10:00:00.000Z",
            "2011-12-30T10:00:00.000Z",
            "2011-12-31T10:00:00.000Z",
            "2012-01-01T10:00:00.000Z",
        ]);
    });

    it("does not mutate frozen inputs", () => {
        const start = new Date("2026-01-01T00:00:00Z");
        const end = new Date("2026-01-03T00:00:00Z");
        const step = Object.freeze({ days: 1 });
        const input = Object.freeze({
            start,
            end,
            step,
            timeZone: "UTC",
        });

        listDatesInInterval(input);

        expect(start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
        expect(end.toISOString()).toBe("2026-01-03T00:00:00.000Z");
        expect(step).toEqual({ days: 1 });
    });
});
