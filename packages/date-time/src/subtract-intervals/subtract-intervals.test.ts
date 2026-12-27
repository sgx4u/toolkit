import { describe, expect, it } from "vitest";
import { subtractIntervals } from "./subtract-intervals.js";

function iso(
    pieces: readonly { start: Date; end: Date }[] | undefined,
): string[][] {
    return (pieces ?? []).map((piece) => [
        piece.start.toISOString(),
        piece.end.toISOString(),
    ]);
}

describe("subtractIntervals", () => {
    const source = { start: new Date(0), end: new Date(10) };

    it("returns the parts of the source that were not removed", () => {
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(2), end: new Date(4) }],
                }),
            ),
        ).toEqual([
            [new Date(0)?.toISOString(), new Date(2)?.toISOString()],
            [new Date(4)?.toISOString(), new Date(10)?.toISOString()],
        ]);
        expect(iso(subtractIntervals({ ...source, removed: [] }))).toEqual([
            [new Date(0)?.toISOString(), new Date(10)?.toISOString()],
        ]);
        expect(
            subtractIntervals({
                ...source,
                removed: [{ start: new Date(0), end: new Date(10) }],
            }),
        ).toEqual([]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(-20), end: new Date(-5) }],
                }),
            ),
        ).toEqual([[new Date(0)?.toISOString(), new Date(10)?.toISOString()]]);
    });

    it("matches the documented examples", () => {
        expect(
            subtractIntervals({
                start: new Date(0),
                end: new Date(10),
                removed: [{ start: new Date(2), end: new Date(4) }],
            })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]),
        ).toEqual([
            [0, 2],
            [4, 10],
        ]);
        expect(
            subtractIntervals({
                start: new Date(0),
                end: new Date(10),
                removed: [{ start: new Date(0), end: new Date(10) }],
            }),
        ).toEqual([]);
        expect(
            subtractIntervals({
                start: new Date(0),
                end: new Date(10),
                removed: [],
            })?.map((piece) => [piece.start.getTime(), piece.end.getTime()]),
        ).toEqual([[0, 10]]);
    });

    it("trims overlaps, merges removed pieces, and ignores an empty cut", () => {
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(-5), end: new Date(3) }],
                }),
            ),
        ).toEqual([[new Date(3)?.toISOString(), new Date(10)?.toISOString()]]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(7), end: new Date(15) }],
                }),
            ),
        ).toEqual([[new Date(0)?.toISOString(), new Date(7)?.toISOString()]]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [
                        { start: new Date(8), end: new Date(9) },
                        { start: new Date(1), end: new Date(2) },
                    ],
                }),
            ),
        ).toEqual([
            [new Date(0)?.toISOString(), new Date(1)?.toISOString()],
            [new Date(2)?.toISOString(), new Date(8)?.toISOString()],
            [new Date(9)?.toISOString(), new Date(10)?.toISOString()],
        ]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [
                        { start: new Date(1), end: new Date(5) },
                        { start: new Date(3), end: new Date(6) },
                    ],
                }),
            ),
        ).toEqual([
            [new Date(0)?.toISOString(), new Date(1)?.toISOString()],
            [new Date(6)?.toISOString(), new Date(10)?.toISOString()],
        ]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(2), end: new Date(2) }],
                }),
            ),
        ).toEqual([[new Date(0)?.toISOString(), new Date(10)?.toISOString()]]);
        expect(
            subtractIntervals({
                start: new Date(5),
                end: new Date(5),
                removed: [{ start: new Date(0), end: new Date(10) }],
            }),
        ).toEqual([]);
    });

    it("cuts calendar instants, including leap day and the year bounds", () => {
        expect(
            iso(
                subtractIntervals({
                    start: new Date("2024-02-28T00:00:00Z"),
                    end: new Date("2024-03-02T00:00:00Z"),
                    removed: [
                        {
                            start: new Date("2024-02-29T00:00:00Z"),
                            end: new Date("2024-03-01T00:00:00Z"),
                        },
                    ],
                }),
            ),
        ).toEqual([
            ["2024-02-28T00:00:00.000Z", "2024-02-29T00:00:00.000Z"],
            ["2024-03-01T00:00:00.000Z", "2024-03-02T00:00:00.000Z"],
        ]);
        expect(
            iso(
                subtractIntervals({
                    start: new Date("0000-01-01T00:00:00Z"),
                    end: new Date("0000-01-03T00:00:00Z"),
                    removed: [
                        {
                            start: new Date("0000-01-01T12:00:00Z"),
                            end: new Date("0000-01-02T00:00:00Z"),
                        },
                    ],
                }),
            ),
        ).toEqual([
            ["0000-01-01T00:00:00.000Z", "0000-01-01T12:00:00.000Z"],
            ["0000-01-02T00:00:00.000Z", "0000-01-03T00:00:00.000Z"],
        ]);
        expect(
            iso(
                subtractIntervals({
                    start: new Date("9999-12-30T00:00:00Z"),
                    end: new Date("9999-12-31T00:00:00Z"),
                    removed: [
                        {
                            start: new Date("9999-12-30T12:00:00Z"),
                            end: new Date("9999-12-31T00:00:00Z"),
                        },
                    ],
                }),
            ),
        ).toEqual([["9999-12-30T00:00:00.000Z", "9999-12-30T12:00:00.000Z"]]);
    });

    it("stops at the source end when a cut starts after it", () => {
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [{ start: new Date(15), end: new Date(20) }],
                }),
            ),
        ).toEqual([[new Date(0).toISOString(), new Date(10).toISOString()]]);
        expect(
            iso(
                subtractIntervals({
                    ...source,
                    removed: [
                        { start: new Date(4), end: new Date(6) },
                        { start: new Date(12), end: new Date(14) },
                    ],
                }),
            ),
        ).toEqual([
            [new Date(0).toISOString(), new Date(4).toISOString()],
            [new Date(6).toISOString(), new Date(10).toISOString()],
        ]);
    });

    it("returns undefined for bad intervals", () => {
        expect(
            subtractIntervals({
                start: new Date(10),
                end: new Date(0),
                removed: [],
            }),
        ).toBeUndefined();
        expect(
            subtractIntervals({
                ...source,
                removed: [{ start: new Date(4), end: new Date(2) }],
            }),
        ).toBeUndefined();
        expect(
            subtractIntervals({
                start: new Date("not-a-date"),
                end: new Date(1),
                removed: [],
            }),
        ).toBeUndefined();
    });

    it("does not mutate frozen inputs or reuse their dates", () => {
        const start = new Date(0);
        const end = new Date(10);
        const cutStart = new Date(2);
        const cutEnd = new Date(4);
        const removed = Object.freeze([
            Object.freeze({ start: cutStart, end: cutEnd }),
        ]);
        const input = Object.freeze({ start, end, removed });
        const pieces = subtractIntervals(input);

        expect(pieces?.[0]?.start).not.toBe(start);
        expect(start.getTime()).toBe(0);
        expect(cutStart.getTime()).toBe(2);
        expect(removed).toHaveLength(1);
    });
});

describe("subtractIntervals timeZone", () => {
    const day = { start: "2026-01-01", end: "2026-01-02", removed: [] };

    it("reads a date-only string as midnight in timeZone", () => {
        expect(
            subtractIntervals({ ...day, timeZone: "Asia/Kolkata" })?.map(
                (piece) => piece.start.toISOString(),
            ),
        ).toEqual(["2025-12-31T18:30:00.000Z"]);
    });

    it("returns undefined for a zone the runtime cannot use", () => {
        expect(
            subtractIntervals({ ...day, timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("reads strings and numbers in the removed intervals", () => {
        expect(
            subtractIntervals({
                start: "2024-03-10",
                end: "2024-03-12",
                removed: [
                    { start: 0, end: "2024-03-10T06:00:00Z" },
                    { start: "2024-03-11", end: "2024-03-12" },
                ],
                timeZone: "America/New_York",
            })?.map((piece) => [
                piece.start.toISOString(),
                piece.end.toISOString(),
            ]),
        ).toEqual([["2024-03-10T06:00:00.000Z", "2024-03-11T04:00:00.000Z"]]);
    });
});
