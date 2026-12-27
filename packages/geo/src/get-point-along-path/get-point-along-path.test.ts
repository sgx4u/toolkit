import { describe, expect, it } from "vitest";
import { getBearing } from "../get-bearing/get-bearing.js";
import { getPathLength } from "../get-path-length/get-path-length.js";
import { getPointAlongPath } from "./get-point-along-path.js";

const degree = 111195.0802335329;
const path = [
    { latitude: 0, longitude: 179 },
    { latitude: 0, longitude: 179 },
    { latitude: 0, longitude: -179 },
    { latitude: 1, longitude: -179 },
];

describe("getPointAlongPath", () => {
    it("walks over the antimeridian and turns north", () => {
        const east = getPointAlongPath({ path, distance: degree * 1.5 })!;

        expect(east.coordinate.longitude).toBeCloseTo(-179.5, 9);
        expect(east.bearing).toBeCloseTo(90, 9);

        const north = getPointAlongPath({ path, distance: degree * 2.5 })!;

        expect(north.coordinate.latitude).toBeCloseTo(0.5, 9);
        expect(north.bearing).toBeCloseTo(0, 9);
    });

    it("holds to the ends", () => {
        expect(getPointAlongPath({ path, distance: -5 })).toEqual(
            getPointAlongPath({ path, distance: 0 }),
        );

        const end = getPointAlongPath({
            path,
            distance: Number.POSITIVE_INFINITY,
        })!;

        expect(end.coordinate).toEqual(path[3]);
        expect(end.bearing).toBeCloseTo(0, 9);
    });

    it("goes over a pole", () => {
        const over = getPointAlongPath({
            path: [
                { latitude: 89, longitude: 0 },
                { latitude: 89, longitude: 180 },
            ],
            distance: degree * 1.5,
        })!;

        expect(over.coordinate.latitude).toBeCloseTo(89.5, 9);
        expect(Math.abs(over.coordinate.longitude)).toBeCloseTo(180, 9);
        expect(over.bearing).toBeCloseTo(180, 6);
    });

    it("answers for an empty path and a path that does not move", () => {
        expect(getPointAlongPath({ path: [], distance: 1 })).toBeUndefined();
        expect(
            getPointAlongPath({ path: path.slice(0, 2), distance: 10 }),
        ).toEqual({ coordinate: path[0], bearing: 0 });
    });

    it("refuses a distance that is not a number", () => {
        expect(() => getPointAlongPath({ path, distance: Number.NaN })).toThrow(
            "getPointAlongPath: distance",
        );
    });

    it("gives the bearing of a leg at every point of a path", () => {
        for (let turn = 1; turn <= 500; turn += 1) {
            const points = [0, 1, 2, 3].map((index) => ({
                latitude: 51 + ((turn * 0.618034 + index * 0.37) % 1) / 100,
                longitude: -0.1 + ((turn * 0.414214 + index * 0.71) % 1) / 10,
            }));
            for (let end = 1; end < points.length; end += 1) {
                const distance = getPathLength({
                    path: points.slice(0, end + 1),
                });
                const { bearing } = getPointAlongPath({
                    path: points,
                    distance,
                })!;
                // The leg that starts here, or the last one at the end.
                const from = Math.min(end, points.length - 2);
                const leg = getBearing({
                    from: points[from]!,
                    to: points[from + 1]!,
                });

                expect(Math.abs(bearing - leg)).toBeLessThan(0.1);
            }
        }
    });

    it("skips a point repeated as longitude 180 and -180", () => {
        const points = [
            { latitude: 0, longitude: 179 },
            { latitude: 0, longitude: 180 },
            { latitude: 0, longitude: -180 },
        ];
        const distance = getPathLength({ path: points });

        expect(
            getPointAlongPath({ path: points, distance })!.bearing,
        ).toBeCloseTo(90, 9);
    });

    it("reads the distance in the unit given", () => {
        expect(
            getPointAlongPath({ path, distance: 200, unit: "kilometer" }),
        ).toEqual(getPointAlongPath({ path, distance: 200_000 }));
    });

    it("gives the first point exactly at a distance of 0", () => {
        const from = { latitude: 10, longitude: 10 };
        const to = { latitude: 40.6413, longitude: -73.7781 };

        expect(
            getPointAlongPath({ path: [from, to], distance: 0 })!.coordinate,
        ).toEqual(from);
    });
});
