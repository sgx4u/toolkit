import { describe, expect, it } from "vitest";
import { isInBoundingBox } from "./is-in-bounding-box.js";

const inside = (
    latitude: number,
    longitude: number,
    west: number,
    east: number,
): boolean =>
    isInBoundingBox({
        coordinate: { latitude, longitude },
        box: { south: -10, west, north: 10, east },
    });

describe("isInBoundingBox", () => {
    it("counts the edges", () => {
        expect(inside(10, 20, 0, 20)).toBe(true);
        expect(inside(10.1, 20, 0, 20)).toBe(false);
        expect(inside(0, 20.1, 0, 20)).toBe(false);
    });

    it("handles a box over the antimeridian", () => {
        expect(inside(0, -175, 170, -170)).toBe(true);
        expect(inside(0, 180, 170, -170)).toBe(true);
        expect(inside(0, 0, 170, -170)).toBe(false);
        expect(inside(0, -180, 170, 180)).toBe(true);
        expect(inside(0, 180, -180, -170)).toBe(true);
    });

    it("takes a pole whatever its longitude", () => {
        expect(
            isInBoundingBox({
                coordinate: { latitude: 90, longitude: 100 },
                box: { south: 80, west: 0, north: 90, east: 10 },
            }),
        ).toBe(true);
    });

    it("refuses a box out of order", () => {
        expect(() =>
            isInBoundingBox({
                coordinate: { latitude: 0, longitude: 0 },
                box: { south: 1, west: 0, north: 0, east: 0 },
            }),
        ).toThrow("isInBoundingBox: box");
    });
});
