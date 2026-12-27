import { describe, expect, it } from "vitest";
import { assignIntervalLanes } from "./assign-interval-lanes.js";

describe("assignIntervalLanes", () => {
    it("places overlapping intervals on the lowest free lane", () => {
        expect(
            assignIntervalLanes({
                intervals: [
                    { start: new Date(0), end: new Date(10) },
                    { start: new Date(5), end: new Date(15) },
                    { start: new Date(15), end: new Date(20) },
                ],
            }),
        ).toEqual([
            { lane: 0, laneCount: 2 },
            { lane: 1, laneCount: 2 },
            { lane: 0, laneCount: 1 },
        ]);
    });

    it("accepts the bare list and keeps input order", () => {
        expect(
            assignIntervalLanes([
                { start: new Date(5), end: new Date(15) },
                { start: new Date(0), end: new Date(10) },
            ]),
        ).toEqual([
            { lane: 1, laneCount: 2 },
            { lane: 0, laneCount: 2 },
        ]);
    });

    it("lets touching intervals share a lane", () => {
        expect(
            assignIntervalLanes([
                { start: new Date(0), end: new Date(10) },
                { start: new Date(10), end: new Date(20) },
            ]),
        ).toEqual([
            { lane: 0, laneCount: 1 },
            { lane: 0, laneCount: 1 },
        ]);
    });

    it("gives an empty interval lane 0 and laneCount 1", () => {
        expect(
            assignIntervalLanes([
                { start: new Date(5), end: new Date(5) },
                { start: new Date(0), end: new Date(10) },
            ]),
        ).toEqual([
            { lane: 0, laneCount: 1 },
            { lane: 0, laneCount: 1 },
        ]);
    });

    it("places a longer interval first when starts are equal", () => {
        expect(
            assignIntervalLanes([
                { start: new Date(0), end: new Date(5) },
                { start: new Date(0), end: new Date(10) },
            ]),
        ).toEqual([
            { lane: 1, laneCount: 2 },
            { lane: 0, laneCount: 2 },
        ]);
    });

    it("matches the definition on random lists", () => {
        const random = seededRandom(7);
        for (let round = 0; round < 300; round += 1) {
            const spans = Array.from({ length: random(14) }, () => {
                const start = random(30);

                return { start, end: start + random(9) };
            });
            const lanes = assignIntervalLanes(
                spans.map(({ start, end }) => ({
                    start: new Date(start),
                    end: new Date(end),
                })),
            );

            expect(lanes).toEqual(lanesByDefinition(spans));
        }
    });

    it("places 100,000 intervals in under two seconds", () => {
        const intervals = Array.from({ length: 100_000 }, (_, index) => ({
            start: new Date(index),
            end: new Date(200_000 - index),
        }));
        const before = performance.now();
        const lanes = assignIntervalLanes(intervals);

        expect(lanes?.at(-1)).toEqual({ lane: 99_999, laneCount: 100_000 });
        expect(performance.now() - before).toBeLessThan(2000);
    });

    it("returns undefined for an unusable interval", () => {
        expect(
            assignIntervalLanes({
                intervals: [{ start: new Date(10), end: new Date(0) }],
            }),
        ).toBeUndefined();
        expect(
            assignIntervalLanes({
                intervals: [{ start: new Date(0), end: new Date(10) }],
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
    });
});

type NumberSpanType = { start: number; end: number };

/** Places spans one by one, checking every pair. */
function lanesByDefinition(
    spans: readonly NumberSpanType[],
): { lane: number; laneCount: number }[] {
    const overlaps = (first: NumberSpanType, second: NumberSpanType) =>
        Math.min(first.end, second.end) > Math.max(first.start, second.start);
    const result = spans.map(() => ({ lane: 0, laneCount: 1 }));
    const order = spans
        .map((span, index) => ({ ...span, index }))
        .filter(({ start, end }) => end > start)
        .sort(
            (first, second) =>
                first.start - second.start || second.end - first.end,
        );
    for (const [position, span] of order.entries()) {
        const taken = order
            .slice(0, position)
            .filter((earlier) => overlaps(earlier, span))
            .map(({ index }) => result[index]!.lane);
        let lane = 0;
        while (taken.includes(lane)) lane += 1;
        result[span.index]!.lane = lane;
    }

    for (const span of order) {
        const group = new Set([span]);
        for (const member of group) {
            for (const other of order) {
                if (overlaps(member, other)) group.add(other);
            }
        }

        result[span.index]!.laneCount =
            1 + Math.max(...[...group].map(({ index }) => result[index]!.lane));
    }

    return result;
}

/** Whole numbers from 0 up to a maximum, the same on every run. */
function seededRandom(seed: number): (maximum: number) => number {
    let state = seed;

    return (maximum) => {
        state = (state * 16_807) % 2_147_483_647;

        return state % maximum;
    };
}
