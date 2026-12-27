import { describe, expect, it } from "vitest";
import { splitInterval } from "./split-interval.js";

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
    });

    it("matches the documented examples", () => {
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(10),
                step: { milliseconds: 4 },
            })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]),
        ).toEqual([
            [0, 4],
            [4, 8],
            [8, 10],
        ]);
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(0),
                step: { milliseconds: 4 },
            }),
        ).toEqual([]);
        expect(
            splitInterval({
                start: new Date("2026-01-31T00:00:00Z"),
                end: new Date("2026-03-15T00:00:00Z"),
                step: { months: 1 },
                timeZone: "UTC",
            })?.map((piece) => [
                piece.start.toISOString(),
                piece.end.toISOString(),
            ]),
        ).toEqual([
            ["2026-01-31T00:00:00.000Z", "2026-02-28T00:00:00.000Z"],
            ["2026-02-28T00:00:00.000Z", "2026-03-15T00:00:00.000Z"],
        ]);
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

    it("returns undefined when the step is not positive or the result is too long", () => {
        const interval = { start: new Date(0), end: new Date(10) };

        expect(
            splitInterval({ ...interval, step: { milliseconds: 0 } }),
        ).toBeUndefined();
        expect(
            splitInterval({ ...interval, step: { hours: -1 } }),
        ).toBeUndefined();
        expect(
            splitInterval({ ...interval, step: { days: -1 } }),
        ).toBeUndefined();
        expect(splitInterval({ ...interval, step: {} })).toBeUndefined();
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(100_001),
                step: { milliseconds: 1 },
            }),
        ).toBeUndefined();
        expect(
            splitInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                step: { days: 1 },
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it.each([
        { scenario: "days", step: { days: -1 } },
        { scenario: "years", step: { years: -1 } },
    ])(
        "returns undefined when a calendar step in $scenario is negative",
        ({ step }) => {
            expect(
                splitInterval({
                    start: new Date(0),
                    end: new Date(10),
                    step,
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        },
    );

    it("returns undefined when a positive step is shorter than one millisecond", () => {
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(10),
                step: { milliseconds: 0.4 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when the step is not a duration", () => {
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(10),
                step: "nope" as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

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

    it("returns undefined for a bad zone or step even when the dates are garbage", () => {
        expect(
            splitInterval({
                start: "nope",
                end: "nope",
                step: { days: 1 },
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            splitInterval({
                start: "nope",
                end: "nope",
                step: { days: -1 },
            }),
        ).toBeUndefined();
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

    it("returns undefined on the widest interval with an hour step", () => {
        expect(
            splitInterval({
                start: -8.64e15,
                end: 8.64e15,
                step: { hours: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("lands a skipped wall time forward by the gap", () => {
        const pieces = splitInterval({
            start: "2026-03-07T07:30:00Z",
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
    });

    it("gives no piece to a day that the zone skips whole", () => {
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

    it("rounds every piece edge to the nearest millisecond", () => {
        expect(
            splitInterval({
                start: new Date(0),
                end: new Date(7),
                step: { milliseconds: 1.5 },
                timeZone: "UTC",
            })?.map((piece) => piece.start.getTime()),
        ).toEqual([0, 2, 3, 5, 6]);
    });

    it("does not mutate frozen inputs", () => {
        const start = new Date(0);
        const end = new Date(10);
        const step = Object.freeze({ milliseconds: 4 });
        const input = Object.freeze({ start, end, step });

        splitInterval(input);

        expect(start.getTime()).toBe(0);
        expect(end.getTime()).toBe(10);
        expect(step).toEqual({ milliseconds: 4 });
    });
});
