import { describe, expect, expectTypeOf, it } from "vitest";
import { downsampleSeries } from "./downsample-series.js";

type PointType = { x: number; y: number };

/** A flat series with one value per step. */
function createSeries(values: number[]): PointType[] {
    return values.map((y, x) => ({ x, y }));
}

describe("downsampleSeries", () => {
    it("keeps the first point, the last point, a peak and a dip", () => {
        const values = Array.from({ length: 1000 }, () => 0);
        values[137] = 50;
        values[712] = -50;
        const series = createSeries(values);

        const kept = downsampleSeries({
            array: series,
            x: "x",
            y: "y",
            count: 10,
        });

        expect(kept).toHaveLength(10);
        expect(kept[0]).toBe(series[0]);
        expect(kept.at(-1)).toBe(series[999]);
        expect(kept).toContain(series[137]);
        expect(kept).toContain(series[712]);
    });

    it("can drop one of two peaks in neighbouring buckets", () => {
        const series = createSeries([0, 50, 0, 50, 0, 0, 0, 0, 0, 0]);

        expect(
            downsampleSeries({ array: series, x: "x", y: "y", count: 5 }).map(
                (point) => point.x,
            ),
        ).toEqual([0, 1, 4, 6, 9]);
    });

    it("picks the point of the largest triangle in each bucket", () => {
        // Buckets [1, 3) and [3, 5). The first point is (0, 0) and the next
        // average is (3.5, 2), so (2, 8) wins over (1, 1). From (2, 8) toward
        // the last point (5, 0), (3, 2) wins over (4, 2).
        const series = createSeries([0, 1, 8, 2, 2, 0]);

        expect(
            downsampleSeries({ array: series, x: "x", y: "y", count: 4 }).map(
                (point) => point.x,
            ),
        ).toEqual([0, 2, 3, 5]);
    });

    it("keeps count points in ascending order for every count", () => {
        const series = createSeries(
            Array.from({ length: 101 }, (_, index) => (index * 37) % 19),
        );
        for (let count = 2; count < 101; count += 1) {
            const positions = downsampleSeries({
                array: series,
                x: "x",
                y: "y",
                count,
            }).map((point) => point.x);

            expect(positions).toHaveLength(count);
            expect(new Set(positions).size).toBe(count);
            expect(positions).toEqual([...positions].sort((a, b) => a - b));
        }
    });

    it("gives the two ends for a count of 2", () => {
        expect(
            downsampleSeries({
                array: createSeries([1, 9, 2]),
                x: "x",
                y: "y",
                count: 2,
            }),
        ).toEqual([
            { x: 0, y: 1 },
            { x: 2, y: 2 },
        ]);
    });

    it("copies an array that is not longer than count", () => {
        const series = createSeries([1, 2, 3]);
        const kept = downsampleSeries({
            array: series,
            x: "x",
            y: "y",
            count: 3,
        });

        expect(kept).toEqual(series);
        expect(kept).not.toBe(series);
        expect(downsampleSeries({ array: [], x: 0, y: 1, count: 5 })).toEqual(
            [],
        );
    });

    it("reads points with functions, such as dates", () => {
        const readings = [1, 2, 30, 2, 1].map((value, day) => ({
            date: new Date(Date.UTC(2026, 0, day + 1)),
            value,
        }));

        const kept = downsampleSeries({
            array: readings,
            x: (reading) => reading.date.getTime(),
            y: (reading) => reading.value,
            count: 3,
        });

        expect(kept.map((reading) => reading.value)).toEqual([1, 30, 1]);
        expectTypeOf(kept).toEqualTypeOf<typeof readings>();
    });

    it("handles a large series without changing it", () => {
        const series = createSeries(
            Array.from({ length: 200_000 }, (_, index) => index % 100),
        );

        expect(
            downsampleSeries({ array: series, x: "x", y: "y", count: 800 }),
        ).toHaveLength(800);
        expect(series).toHaveLength(200_000);
    });

    it.each([1, 0, -5, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws for a count of %s",
        (count) => {
            expect(() =>
                downsampleSeries({ array: [], x: 0, y: 1, count }),
            ).toThrow(
                `downsampleSeries: count must be a whole number of at least 2, received ${count}`,
            );
        },
    );

    it("does not compile for a key that does not hold a number", () => {
        const items = [{ n: 1, at: new Date() }];
        const compileOnly = (): void => {
            // @ts-expect-error -- `x` must name a number
            downsampleSeries({ array: items, x: "at", y: "n", count: 2 });
            // @ts-expect-error -- `y` must name a number
            downsampleSeries({ array: items, x: "n", y: "typo", count: 2 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
