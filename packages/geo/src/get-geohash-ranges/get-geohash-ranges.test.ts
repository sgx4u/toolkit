import { describe, expect, it } from "vitest";
import { encodeGeohash } from "../encode-geohash/encode-geohash.js";
import { getDestinationPoint } from "../get-destination-point/get-destination-point.js";
import { getGeohashRanges } from "./get-geohash-ranges.js";
import type { CoordinateType } from "../types/geo.type.js";

/** Checks that places all over the circle fall in a range. */
function expectCovered(center: CoordinateType, radius: number): void {
    const ranges = getGeohashRanges({ center, radius });
    for (let bearing = 0; bearing < 360; bearing += 3) {
        for (const share of [0, 0.5, 0.999999]) {
            const geohash = encodeGeohash({
                coordinate: getDestinationPoint({
                    from: center,
                    bearing,
                    distance: radius * share,
                }),
            });

            expect(
                ranges.some(
                    ({ start, end }) => geohash >= start && geohash <= end,
                ),
            ).toBe(true);
        }
    }
    expect(ranges.length).toBeLessThanOrEqual(32);
}

describe("getGeohashRanges", () => {
    it("covers circles anywhere on the earth", () => {
        for (let turn = 1; turn <= 100; turn += 1) {
            expectCovered(
                {
                    latitude: ((turn * 0.618034) % 1) * 180 - 90,
                    longitude: ((turn * 0.414214) % 1) * 360 - 180,
                },
                10 ** (turn % 8),
            );
        }
    });

    it.each([
        [0, 180],
        [10, -180],
        [0, 179.999],
        [89.999, 0],
        [-90, 0],
        [0, 0],
    ])("covers a circle at %s, %s", (latitude, longitude) => {
        expectCovered({ latitude, longitude }, 500);
        expectCovered({ latitude, longitude }, 500_000);
    });

    it("finds a place written with longitude 180 or -180", () => {
        const ranges = getGeohashRanges({
            center: { latitude: 0, longitude: 180 },
            radius: 0,
        });
        for (const longitude of [180, -180]) {
            const geohash = encodeGeohash({
                coordinate: { latitude: 0, longitude },
            });

            expect(
                ranges.some(
                    ({ start, end }) => geohash >= start && geohash <= end,
                ),
            ).toBe(true);
        }
    });

    it("stays small for a radius of 0 at longitude -180 and 540", () => {
        for (const longitude of [-180, 540]) {
            const ranges = getGeohashRanges({
                center: { latitude: 0, longitude },
                radius: 0,
            });

            expect(ranges.every(({ start }) => start.length === 9)).toBe(true);
        }
    });

    it("gives one range for the whole earth", () => {
        expect(
            getGeohashRanges({
                center: { latitude: 0, longitude: 0 },
                radius: Number.MAX_SAFE_INTEGER,
            }),
        ).toEqual([{ start: "0", end: "z".repeat(20) }]);
    });

    it.each(["und", "en-US", "de", "fr", "es", "sv", "tr", "ja", "zh"])(
        "finds places under the %s collation",
        (locale) => {
            const { compare } = new Intl.Collator(locale);
            const center = { latitude: 48.8584, longitude: 2.2945 };
            const ranges = getGeohashRanges({ center, radius: 1000 });
            for (const length of [9, 20]) {
                const geohash = encodeGeohash({ coordinate: center, length });

                expect(
                    ranges.some(
                        ({ start, end }) =>
                            compare(start, geohash) <= 0 &&
                            compare(geohash, end) <= 0,
                    ),
                ).toBe(true);
            }
        },
    );

    it("refuses a negative radius", () => {
        expect(() =>
            getGeohashRanges({
                center: { latitude: 0, longitude: 0 },
                radius: -1,
            }),
        ).toThrow("getGeohashRanges: radius");
    });

    it("reads the radius in the unit given", () => {
        const center = { latitude: 48.8584, longitude: 2.2945 };

        expect(
            getGeohashRanges({ center, radius: 2, unit: "kilometer" }),
        ).toEqual(getGeohashRanges({ center, radius: 2000 }));
    });
});
