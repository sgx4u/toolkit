import { describe, expect, it } from "vitest";
import { expandBoundingBox } from "./expand-bounding-box.js";

const box = { south: 59, west: 179, north: 60, east: -179 };

describe("expandBoundingBox", () => {
    it("grows more in longitude far from the equator", () => {
        const grown = expandBoundingBox({
            box,
            distance: 111.1950802335329,
            unit: "kilometer",
        });

        expect(grown.south).toBeCloseTo(58, 9);
        expect(grown.north).toBeCloseTo(61, 9);
        expect(grown.west).toBeCloseTo(177, 2);
        expect(grown.east).toBeCloseTo(-177, 2);
        expect(box.south).toBe(59);
    });

    it("covers every longitude at a pole", () => {
        expect(
            expandBoundingBox({
                box: { ...box, north: 89.9 },
                distance: 100_000,
            }),
        ).toMatchObject({ north: 90, west: -180, east: 180 });
    });

    it("copies the box for no distance", () => {
        const same = expandBoundingBox({ box, distance: 0 });

        expect(same).toEqual(box);
        expect(same).not.toBe(box);
    });

    it("refuses a negative distance", () => {
        expect(() => expandBoundingBox({ box, distance: -1 })).toThrow(
            "expandBoundingBox: distance",
        );
    });

    it("leaves a box at a pole as it is for a distance of 0", () => {
        const polar = { south: 80, west: 10, north: 90, east: 20 };

        expect(expandBoundingBox({ box: polar, distance: 0 })).toEqual(polar);
    });
});
