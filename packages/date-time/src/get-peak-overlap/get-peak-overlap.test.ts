import { describe, expect, it } from "vitest";
import { getPeakOverlap } from "./get-peak-overlap.js";

describe("getPeakOverlap", () => {
    it("returns the peak count and every stretch at that count", () => {
        const peak = getPeakOverlap({
            intervals: [
                { start: new Date(0), end: new Date(10) },
                { start: new Date(5), end: new Date(15) },
                { start: new Date(12), end: new Date(20) },
            ],
        });
        expect(peak?.count).toBe(2);
        expect(
            peak?.intervals.map((interval) => [
                interval.start.getTime(),
                interval.end.getTime(),
            ]),
        ).toEqual([
            [5, 10],
            [12, 15],
        ]);
    });

    it("gives a count of 0 and an empty list for no intervals", () => {
        expect(getPeakOverlap([])).toEqual({ count: 0, intervals: [] });
        expect(getPeakOverlap({ intervals: [] })).toEqual({
            count: 0,
            intervals: [],
        });
    });

    it("ignores empty intervals and touching ends", () => {
        expect(
            getPeakOverlap([
                { start: new Date(0), end: new Date(10) },
                { start: new Date(10), end: new Date(20) },
                { start: new Date(5), end: new Date(5) },
            ]),
        ).toEqual({
            count: 1,
            intervals: [{ start: new Date(0), end: new Date(20) }],
        });
    });

    it("matches a brute-force scan of the timeline", () => {
        let state = 11;
        const random = (maximum: number): number => {
            state = (state * 16_807) % 2_147_483_647;

            return state % maximum;
        };
        for (let round = 0; round < 300; round += 1) {
            const intervals = Array.from({ length: random(12) }, () => {
                const start = random(30);

                return {
                    start: new Date(start),
                    end: new Date(start + random(9)),
                };
            });
            const found = getPeakOverlap({ intervals });

            expect({
                count: found?.count,
                intervals: found?.intervals.map(({ start, end }) => [
                    start.getTime(),
                    end.getTime(),
                ]),
            }).toEqual(brutePeak(intervals));
        }
    });

    it("returns undefined for an unusable interval", () => {
        expect(
            getPeakOverlap({
                intervals: [{ start: new Date(10), end: new Date(0) }],
            }),
        ).toBeUndefined();
    });
});

/** Peak overlap by testing every instant between the earliest start and latest end. */
function brutePeak(intervals: readonly { start: Date; end: Date }[]): {
    count: number;
    intervals: [number, number][];
} {
    const usable = intervals.filter(
        (interval) => interval.end.getTime() > interval.start.getTime(),
    );
    if (usable.length === 0) return { count: 0, intervals: [] };

    const start = Math.min(
        ...usable.map((interval) => interval.start.getTime()),
    );
    const end = Math.max(...usable.map((interval) => interval.end.getTime()));
    let peak = 0;
    const counts: number[] = [];
    for (let time = start; time < end; time += 1) {
        const count = usable.filter(
            (interval) =>
                interval.start.getTime() <= time &&
                time < interval.end.getTime(),
        ).length;
        counts.push(count);
        if (count > peak) peak = count;
    }

    const stretches: [number, number][] = [];
    let stretchStart: number | undefined;
    for (let offset = 0; offset < counts.length; offset += 1) {
        const time = start + offset;
        if (counts[offset] === peak) {
            if (stretchStart === undefined) stretchStart = time;
        } else if (stretchStart !== undefined) {
            stretches.push([stretchStart, time]);
            stretchStart = undefined;
        }
    }
    if (stretchStart !== undefined) stretches.push([stretchStart, end]);

    return { count: peak, intervals: stretches };
}
