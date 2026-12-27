import { describe, expect, it } from "vitest";
import { isInBoundingBox } from "../is-in-bounding-box/is-in-bounding-box.js";
import { getBoundingBox } from "./get-bounding-box.js";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });

describe("getBoundingBox", () => {
    it("spans ordinary places", () => {
        expect(getBoundingBox([at(1, 2), at(-3, 40), at(5, -6)])).toEqual({
            south: -3,
            west: -6,
            north: 5,
            east: 40,
        });
    });

    it("crosses the antimeridian when that is narrower", () => {
        expect(getBoundingBox([at(0, 170), at(1, -170)])).toEqual({
            south: 0,
            west: 170,
            north: 1,
            east: -170,
        });
        expect(getBoundingBox([at(0, 170), at(0, -180)])).toMatchObject({
            west: 170,
            east: 180,
        });
    });

    it("ignores the longitude of a pole among other places", () => {
        expect(getBoundingBox([at(90, -100), at(80, 10), at(80, 20)])).toEqual({
            south: 80,
            west: 10,
            north: 90,
            east: 20,
        });
        expect(getBoundingBox([at(-90, 5)])).toEqual({
            south: -90,
            west: 5,
            north: -90,
            east: 5,
        });
    });

    it("holds every place it was made from", () => {
        const places = Array.from({ length: 200 }, (_, index) =>
            at(
                ((index * 0.618034) % 1) * 180 - 90,
                ((index * 0.414214) % 1) * 360 - 180,
            ),
        );
        for (const count of [2, 3, 10, 200]) {
            const some = places.slice(0, count);
            const box = getBoundingBox(some)!;

            expect(
                some.every((coordinate) =>
                    isInBoundingBox({ coordinate, box }),
                ),
            ).toBe(true);
        }
    });

    it("gives undefined for none", () => {
        expect(getBoundingBox([])).toBeUndefined();
    });

    it("refuses a bad place", () => {
        expect(() => getBoundingBox([{ latitude: 91, longitude: 0 }])).toThrow(
            "getBoundingBox: coordinates[0].latitude",
        );
    });
});
