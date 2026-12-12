import { describe, expect, it } from "vitest";
import { addDuration, splitInterval } from "../index.js";

function iso(
    pieces: readonly { start: Date; end: Date }[] | undefined,
): string[][] {
    return (pieces ?? []).map((piece) => [
        piece.start.toISOString(),
        piece.end.toISOString(),
    ]);
}

describe("splitInterval", () => {
    it("splits evenly and shortens the last piece", () => {
        expect(
            iso(
                splitInterval({
                    start: new Date(0),
                    end: new Date(10),
                    step: { milliseconds: 4 },
                }),
            ),
        ).toEqual([
            [new Date(0)?.toISOString(), new Date(4)?.toISOString()],
            [new Date(4)?.toISOString(), new Date(8)?.toISOString()],
            [new Date(8)?.toISOString(), new Date(10)?.toISOString()],
        ]);
        expect(
            iso(
                splitInterval({
                    start: new Date(0),
                    end: new Date(8),
                    step: { milliseconds: 4 },
                }),
            ),
        ).toEqual([
            [new Date(0)?.toISOString(), new Date(4)?.toISOString()],
            [new Date(4)?.toISOString(), new Date(8)?.toISOString()],
        ]);
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(0),
                step: { milliseconds: 4 },
            }),
        ).toEqual([]);
    });

    it("steps calendar months across leap day and month end", () => {
        expect(
            iso(
                splitInterval({
                    start: new Date("2024-01-31T00:00:00Z"),
                    end: new Date("2024-05-01T00:00:00Z"),
                    step: { months: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            ["2024-01-31T00:00:00.000Z", "2024-02-29T00:00:00.000Z"],
            ["2024-02-29T00:00:00.000Z", "2024-03-31T00:00:00.000Z"],
            ["2024-03-31T00:00:00.000Z", "2024-04-30T00:00:00.000Z"],
            ["2024-04-30T00:00:00.000Z", "2024-05-01T00:00:00.000Z"],
        ]);
        expect(
            iso(
                splitInterval({
                    start: new Date("2026-01-31T00:00:00Z"),
                    end: new Date("2026-03-15T00:00:00Z"),
                    step: { months: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            ["2026-01-31T00:00:00.000Z", "2026-02-28T00:00:00.000Z"],
            ["2026-02-28T00:00:00.000Z", "2026-03-15T00:00:00.000Z"],
        ]);
        expect(
            iso(
                splitInterval({
                    start: new Date("0000-02-28T00:00:00Z"),
                    end: new Date("0000-03-02T00:00:00Z"),
                    step: { days: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            ["0000-02-28T00:00:00.000Z", "0000-02-29T00:00:00.000Z"],
            ["0000-02-29T00:00:00.000Z", "0000-03-01T00:00:00.000Z"],
            ["0000-03-01T00:00:00.000Z", "0000-03-02T00:00:00.000Z"],
        ]);
        expect(
            iso(
                splitInterval({
                    start: new Date("9999-12-30T00:00:00Z"),
                    end: new Date("9999-12-31T12:00:00Z"),
                    step: { days: 1 },
                    timeZone: "UTC",
                }),
            ),
        ).toEqual([
            ["9999-12-30T00:00:00.000Z", "9999-12-31T00:00:00.000Z"],
            ["9999-12-31T00:00:00.000Z", "9999-12-31T12:00:00.000Z"],
        ]);
    });

    it("keeps a local day across the New York spring-forward", () => {
        expect(
            iso(
                splitInterval({
                    start: new Date("2024-03-09T14:00:00Z"),
                    end: new Date("2024-03-11T13:00:00Z"),
                    step: { days: 1 },
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual([
            ["2024-03-09T14:00:00.000Z", "2024-03-10T13:00:00.000Z"],
            ["2024-03-10T13:00:00.000Z", "2024-03-11T13:00:00.000Z"],
        ]);
        expect(
            iso(
                splitInterval({
                    start: new Date("2024-09-07T04:00:00Z"),
                    end: new Date("2024-09-09T05:00:00Z"),
                    step: { days: 1 },
                    timeZone: "America/Santiago",
                }),
            ),
        ).toEqual([
            ["2024-09-07T04:00:00.000Z", "2024-09-08T04:00:00.000Z"],
            ["2024-09-08T04:00:00.000Z", "2024-09-09T03:00:00.000Z"],
            ["2024-09-09T03:00:00.000Z", "2024-09-09T05:00:00.000Z"],
        ]);
    });

    it("throws when the step is not positive or the result is too long", () => {
        const interval = { start: new Date(0), end: new Date(10) };

        expect(() =>
            splitInterval({ ...interval, step: { milliseconds: 0 } }),
        ).toThrow(RangeError);
        expect(() =>
            splitInterval({ ...interval, step: { hours: -1 } }),
        ).toThrow(RangeError);
        expect(() =>
            splitInterval({ ...interval, step: { days: -1 } }),
        ).toThrow(RangeError);
        expect(() => splitInterval({ ...interval, step: {} })).toThrow(
            RangeError,
        );
        expect(() =>
            splitInterval({
                start: new Date(0),
                end: new Date(100_001),
                step: { milliseconds: 1 },
            }),
        ).toThrow(RangeError);
        expect(() =>
            splitInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                step: { days: 1 },
                timeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
    });
});

describe("splitInterval step validation", () => {
    const interval = { start: new Date(0), end: new Date(10) };

    it.each([
        { scenario: "days", step: { days: -1 } },
        { scenario: "years", step: { years: -1 } },
    ])("throws when a calendar step in $scenario is negative", ({ step }) => {
        expect(() =>
            splitInterval({ ...interval, step, timeZone: "UTC" }),
        ).toThrow(RangeError);
    });

    it("throws when a positive step is shorter than one millisecond", () => {
        expect(() =>
            splitInterval({
                ...interval,
                step: { milliseconds: 0.4 },
                timeZone: "UTC",
            }),
        ).toThrow(
            'splitInterval: expected "step" to be at least one millisecond, but received an object.',
        );
    });

    it("returns undefined when the step is not a duration", () => {
        expect(
            splitInterval({
                ...interval,
                step: "nope" as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("splitInterval day steps", () => {
    it("splits by whole days", () => {
        expect(
            splitInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                step: { days: 1 },
                timeZone: "UTC",
            })?.map((piece) => piece.start.toISOString()),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"]);
    });
});

describe("splitInterval data and options", () => {
    it("returns undefined for an end before the start or a garbage date", () => {
        const step = { days: 1 };

        expect(
            splitInterval({
                start: new Date("2026-01-02T00:00:00Z"),
                end: new Date("2026-01-01T00:00:00Z"),
                step,
            }),
        ).toBeUndefined();
        expect(
            splitInterval({ start: "nope", end: new Date(0), step }),
        ).toBeUndefined();
    });

    it("checks the options before the data", () => {
        expect(() =>
            splitInterval({
                start: "nope",
                end: "nope",
                step: { days: 1 },
                timeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
        expect(() =>
            splitInterval({
                start: "nope",
                end: "nope",
                step: { days: -1 },
            }),
        ).toThrow(RangeError);
    });

    it("reads date-only strings in the given zone", () => {
        expect(
            iso(
                splitInterval({
                    start: "2026-01-01",
                    end: "2026-01-03",
                    step: { days: 1 },
                    timeZone: "Asia/Tokyo",
                }),
            ),
        ).toEqual([
            ["2025-12-31T15:00:00.000Z", "2026-01-01T15:00:00.000Z"],
            ["2026-01-01T15:00:00.000Z", "2026-01-02T15:00:00.000Z"],
        ]);
    });

    it("counts every month from the start, never from a shortened one", () => {
        expect(
            iso(
                splitInterval({
                    start: "2026-01-31T00:00:00Z",
                    end: "2026-05-01T00:00:00Z",
                    step: { months: 1 },
                    timeZone: "UTC",
                }),
            ).map((piece) => piece[1]),
        ).toEqual([
            "2026-02-28T00:00:00.000Z",
            "2026-03-31T00:00:00.000Z",
            "2026-04-30T00:00:00.000Z",
            "2026-05-01T00:00:00.000Z",
        ]);
    });

    it("does not emit an empty last piece", () => {
        expect(
            splitInterval({
                start: 0,
                end: 8,
                step: { milliseconds: 4 },
            })?.length,
        ).toBe(2);
        expect(
            splitInterval({
                start: "2026-01-31T00:00:00Z",
                end: "2026-03-31T00:00:00Z",
                step: { months: 1 },
                timeZone: "UTC",
            })?.length,
        ).toBe(2);
    });

    it("stays fast on the widest interval", () => {
        // A walk over every step would exceed the test's time limit.
        expect(() =>
            splitInterval({
                start: -8.64e15,
                end: 8.64e15,
                step: { hours: 1 },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });
});

describe("splitInterval in a clock gap", () => {
    it("lands where addDuration lands for every piece", () => {
        // 02:30 does not exist in New York on 2026-03-08, so that step is 03:30.
        const start = "2026-03-07T07:30:00Z";
        const pieces = splitInterval({
            start,
            end: "2026-03-11T07:30:00Z",
            step: { days: 1 },
            timeZone: "America/New_York",
        });

        expect(pieces?.map((piece) => piece.end.toISOString())).toEqual([
            "2026-03-08T07:30:00.000Z",
            "2026-03-09T06:30:00.000Z",
            "2026-03-10T06:30:00.000Z",
            "2026-03-11T06:30:00.000Z",
            "2026-03-11T07:30:00.000Z",
        ]);
        pieces?.slice(0, 4).forEach((piece, index) => {
            expect(piece.end.toISOString()).toBe(
                addDuration({
                    date: start,
                    duration: { days: index + 1 },
                    timeZone: "America/New_York",
                })?.toISOString(),
            );
        });
    });
});

describe("splitInterval at the edges", () => {
    it("gives no piece to a day that the zone skips whole", () => {
        // Samoa went from 29 to 31 December 2011.
        expect(
            iso(
                splitInterval({
                    start: "2011-12-29",
                    end: "2012-01-01",
                    step: { days: 1 },
                    timeZone: "Pacific/Apia",
                }),
            ),
        ).toEqual([
            ["2011-12-29T10:00:00.000Z", "2011-12-30T10:00:00.000Z"],
            ["2011-12-30T10:00:00.000Z", "2011-12-31T10:00:00.000Z"],
        ]);
    });

    it.each([
        { years: 1e9 },
        { weeks: Number.MAX_SAFE_INTEGER },
        { years: 1.7e308 },
        { hours: 1.7e308 },
    ])("returns one piece for the step %j", (step) => {
        expect(
            iso(
                splitInterval({
                    start: "2030-04-30",
                    end: "2030-06-01",
                    step,
                    timeZone: "America/New_York",
                }),
            ),
        ).toEqual([["2030-04-30T04:00:00.000Z", "2030-06-01T04:00:00.000Z"]]);
    });
});
