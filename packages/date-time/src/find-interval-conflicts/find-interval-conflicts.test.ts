import { describe, expect, it } from "vitest";
import { findIntervalConflicts } from "./find-interval-conflicts.js";

describe("findIntervalConflicts", () => {
    it("lists overlapping pairs and ignores touching ends", () => {
        const conflicts = findIntervalConflicts({
            intervals: [
                { start: new Date(0), end: new Date(10) },
                { start: new Date(5), end: new Date(15) },
                { start: new Date(15), end: new Date(20) },
            ],
        });
        expect(conflicts).toHaveLength(1);
        expect(conflicts?.[0]?.firstIndex).toBe(0);
        expect(conflicts?.[0]?.secondIndex).toBe(1);
        expect(conflicts?.[0]?.overlap.start.getTime()).toBe(5);
        expect(conflicts?.[0]?.overlap.end.getTime()).toBe(10);
    });

    it("matches a brute-force pair scan on random intervals", () => {
        const intervals = Array.from({ length: 40 }, (_, index) => {
            const start = (index * 7) % 50;
            return { start: new Date(start), end: new Date(start + 8) };
        });
        const found = findIntervalConflicts({ intervals }) ?? [];
        const brute: string[] = [];
        for (let first = 0; first < intervals.length; first += 1) {
            for (
                let second = first + 1;
                second < intervals.length;
                second += 1
            ) {
                const a = intervals[first] as {
                    start: Date;
                    end: Date;
                };
                const b = intervals[second] as {
                    start: Date;
                    end: Date;
                };
                const start = Math.max(a.start.getTime(), b.start.getTime());
                const end = Math.min(a.end.getTime(), b.end.getTime());
                if (end > start)
                    brute.push(`${first}:${second}:${start}:${end}`);
            }
        }
        expect(
            found.map(
                (conflict) =>
                    `${conflict.firstIndex}:${conflict.secondIndex}:${conflict.overlap.start.getTime()}:${conflict.overlap.end.getTime()}`,
            ),
        ).toEqual(brute);
    });

    it("returns undefined for an unusable interval", () => {
        expect(
            findIntervalConflicts({
                intervals: [{ start: new Date(10), end: new Date(0) }],
            }),
        ).toBeUndefined();
    });

    it("takes the list itself and refuses an unusable zone", () => {
        const intervals = [
            { start: 0, end: 10 },
            { start: 5, end: 15 },
        ];

        expect(findIntervalConflicts(intervals)).toEqual(
            findIntervalConflicts({ intervals }),
        );
        expect(
            findIntervalConflicts({ intervals, timeZone: "Nope" }),
        ).toBeUndefined();
    });

    it("returns undefined for more than 100,000 conflicts", () => {
        const intervals = Array.from({ length: 448 }, () => ({
            start: 0,
            end: 1,
        }));

        expect(findIntervalConflicts(intervals)).toBeUndefined();
        expect(findIntervalConflicts(intervals.slice(1))).toHaveLength(99_681);
    });
});

describe("findIntervalConflicts with an empty interval", () => {
    it("never pairs it", () => {
        expect(
            findIntervalConflicts([
                { start: new Date(0), end: new Date(10) },
                { start: new Date(5), end: new Date(5) },
                { start: new Date(3), end: new Date(8) },
            ]),
        ).toEqual([
            {
                firstIndex: 0,
                secondIndex: 2,
                overlap: { start: new Date(3), end: new Date(8) },
            },
        ]);
    });
});
