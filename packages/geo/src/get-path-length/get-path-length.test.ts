import { describe, expect, it } from "vitest";
import { getPathLength } from "./get-path-length.js";

const path = [
    { latitude: 0, longitude: 179 },
    { latitude: 0, longitude: -179 },
    { latitude: 90, longitude: 0 },
];

describe("getPathLength", () => {
    it("adds the steps, over the antimeridian and to a pole", () => {
        expect(getPathLength({ path, unit: "kilometer" })).toBeCloseTo(
            92 * 111.1950802335329,
            6,
        );
    });

    it("can measure on the ellipsoid", () => {
        expect(
            getPathLength({ path: path.slice(1), accurate: true }),
        ).toBeCloseTo(10001965.729, 2);
    });

    it("is 0 for fewer than two points", () => {
        expect(getPathLength({ path: [] })).toBe(0);
        expect(getPathLength({ path: path.slice(0, 1) })).toBe(0);
    });

    it("names a bad point", () => {
        expect(() =>
            getPathLength({
                path: [...path, { latitude: -91, longitude: 0 }],
            }),
        ).toThrow("getPathLength: path[3].latitude");
    });
});
