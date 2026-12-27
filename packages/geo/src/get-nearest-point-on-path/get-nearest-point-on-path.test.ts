import { describe, expect, it } from "vitest";
import { getNearestPointOnPath } from "./get-nearest-point-on-path.js";

const path = [
    { latitude: 0, longitude: 179 },
    { latitude: 0, longitude: -179 },
    { latitude: 2, longitude: -179 },
];
const degree = 111195.0802335329;

describe("getNearestPointOnPath", () => {
    it("snaps over the antimeridian and counts the way", () => {
        const found = getNearestPointOnPath({
            coordinate: { latitude: -1, longitude: 180 },
            path,
        })!;

        expect(found.segmentIndex).toBe(0);
        expect(Math.abs(found.coordinate.longitude)).toBeCloseTo(180, 9);
        expect(found.distance).toBeCloseTo(degree, 4);
        expect(found.distanceAlongPath).toBeCloseTo(degree, 4);
    });

    it("finds a later step and an end", () => {
        const found = getNearestPointOnPath({
            coordinate: { latitude: 3, longitude: -179 },
            path,
        })!;

        expect(found.coordinate).toEqual(path[2]);
        expect(found.segmentIndex).toBe(1);
        expect(found.distanceAlongPath).toBeCloseTo(degree * 4, 4);
    });

    it("takes the earlier of two equal places", () => {
        const found = getNearestPointOnPath({
            coordinate: { latitude: 0, longitude: 0 },
            path: [
                { latitude: 1, longitude: 0 },
                { latitude: 1, longitude: 1 },
                { latitude: 0, longitude: 1 },
            ],
        })!;

        expect(found.segmentIndex).toBe(0);
    });

    it("works from a pole, on one point and on no points", () => {
        const pole = { latitude: 90, longitude: 0 };

        expect(
            getNearestPointOnPath({ coordinate: pole, path })!.distance,
        ).toBeCloseTo(degree * 88, 3);
        expect(
            getNearestPointOnPath({ coordinate: pole, path: [pole] }),
        ).toEqual({
            coordinate: pole,
            distance: 0,
            segmentIndex: 0,
            distanceAlongPath: 0,
        });
        expect(
            getNearestPointOnPath({ coordinate: pole, path: [] }),
        ).toBeUndefined();
    });

    it("measures in the unit asked for and refuses a bad point", () => {
        const coordinate = { latitude: 3, longitude: -179 };
        const found = getNearestPointOnPath({
            coordinate,
            path,
            unit: "kilometer",
        })!;

        expect(found.distance).toBeCloseTo(degree / 1000, 6);
        expect(found.distanceAlongPath).toBeCloseTo((degree * 4) / 1000, 6);
        expect(() =>
            getNearestPointOnPath({
                coordinate,
                path: [...path, { latitude: 91, longitude: 0 }],
            }),
        ).toThrow("getNearestPointOnPath: path[3].latitude");
    });

    it("stays on the path when the whole of a step is equally near", () => {
        const steps = [
            { latitude: -16.66388887312927, longitude: -178.03577892774533 },
            { latitude: -51.614386242393266, longitude: 87.0338931799644 },
        ];
        const { coordinate } = getNearestPointOnPath({
            coordinate: { latitude: 37, longitude: 105 },
            path: steps,
        })!;

        expect(
            getNearestPointOnPath({ coordinate, path: steps })!.distance,
        ).toBeCloseTo(0, 3);
    });
});
