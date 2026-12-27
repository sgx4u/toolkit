import { describe, expect, it } from "vitest";
import { getDistance } from "./get-distance.js";

const london = { latitude: 51.5007, longitude: -0.1246 };
const newYork = { latitude: 40.6892, longitude: -74.0445 };

describe("getDistance", () => {
    it("gives the great-circle distance", () => {
        expect(
            getDistance({ from: london, to: newYork, unit: "kilometer" }),
        ).toBeCloseTo(5574.84, 1);
    });

    it("matches a published ellipsoid distance", () => {
        const distance = getDistance({
            from: { latitude: -41.32, longitude: 174.81 },
            to: { latitude: 40.96, longitude: -5.5 },
            accurate: true,
        });

        expect(distance).toBeCloseTo(19959679.267, 2);
    });

    it("is right across the antimeridian and at the poles", () => {
        const degree = 111195.0802335329;

        expect(
            getDistance({
                from: { latitude: 0, longitude: 179.5 },
                to: { latitude: 0, longitude: -179.5 },
            }),
        ).toBeCloseTo(degree, 6);
        expect(
            getDistance({
                from: { latitude: 90, longitude: 0 },
                to: { latitude: 90, longitude: 100 },
            }),
        ).toBeCloseTo(0, 6);
        expect(
            getDistance({
                from: { latitude: 90, longitude: 0 },
                to: { latitude: -90, longitude: 0 },
            }),
        ).toBeCloseTo(degree * 180, 4);
    });

    it("wraps a longitude past 180", () => {
        expect(
            getDistance({
                from: { latitude: 0, longitude: 361 },
                to: { latitude: 0, longitude: 1 },
            }),
        ).toBe(0);
    });

    it("refuses a latitude off the earth", () => {
        expect(() =>
            getDistance({ from: london, to: { latitude: 91, longitude: 0 } }),
        ).toThrow(
            "getDistance: to.latitude must be from -90 to 90, received 91",
        );
    });
});
