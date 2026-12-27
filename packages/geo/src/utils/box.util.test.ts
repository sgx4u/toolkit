import { describe, expect, it } from "vitest";
import { earthRadius } from "../constants/earth.constants.js";
import { getBoxWidth, growBox } from "./box.util.js";

/** Length of one degree of latitude in meters. */
const degree = (earthRadius * Math.PI) / 180;
const box = { south: 0, west: 170, north: 0, east: -170 };

describe("boxes", () => {
    it("measure across the antimeridian", () => {
        expect(getBoxWidth(box)).toBe(20);
    });

    it("cover every longitude when grown to a pole or round the world", () => {
        expect(growBox(box, 91 * degree)).toEqual({
            south: -90,
            west: -180,
            north: 90,
            east: 180,
        });
        expect(
            growBox({ south: 0, west: -175, north: 0, east: 175 }, 6 * degree),
        ).toMatchObject({ west: -180, east: 180 });
    });

    it("write an eastern side on the antimeridian as 180", () => {
        const grown = growBox(
            { south: 0, west: 160, north: 0, east: 170 },
            10 * degree,
        );

        expect(grown.east).toBeCloseTo(180, 9);
    });

    it("cover the earth for a distance too large to be a number", () => {
        expect(growBox(box, Infinity)).toEqual({
            south: -90,
            west: -180,
            north: 90,
            east: 180,
        });
    });
});
