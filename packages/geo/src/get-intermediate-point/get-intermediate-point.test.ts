import { describe, expect, it } from "vitest";
import { getDistance } from "../get-distance/get-distance.js";
import { getIntermediatePoint } from "./get-intermediate-point.js";

const from = { latitude: 10, longitude: 170 };
const to = { latitude: -20, longitude: -160 };

describe("getIntermediatePoint", () => {
    it("splits the way by distance across the antimeridian", () => {
        const point = getIntermediatePoint({ from, to, fraction: 0.25 });
        const whole = getDistance({ from, to });

        expect(getDistance({ from, to: point })).toBeCloseTo(whole / 4, 4);
        expect(getDistance({ from: point, to })).toBeCloseTo(
            (whole * 3) / 4,
            4,
        );
    });

    it("gives the ends at 0 and 1", () => {
        expect(getIntermediatePoint({ from, to, fraction: 0 })).toEqual(from);
        expect(getIntermediatePoint({ from, to, fraction: 1 })).toEqual(to);
    });

    it("works between the poles and between equal places", () => {
        const middle = getIntermediatePoint({
            from: { latitude: 90, longitude: 0 },
            to: { latitude: -90, longitude: 0 },
            fraction: 0.5,
        });

        expect(middle.latitude).toBeCloseTo(0, 9);
        expect(
            getIntermediatePoint({ from, to: from, fraction: 0.5 }).latitude,
        ).toBeCloseTo(10, 9);
    });

    it.each([-0.1, 1.1, Number.NaN])("refuses the fraction %s", (fraction) => {
        expect(() => getIntermediatePoint({ from, to, fraction })).toThrow(
            "getIntermediatePoint: fraction must be from 0 to 1",
        );
    });

    it("gives the two ends exactly", () => {
        const from = { latitude: 10, longitude: 10 };
        const to = { latitude: 40.6413, longitude: -73.7781 };

        expect(getIntermediatePoint({ from, to, fraction: 0 })).toEqual(from);
        expect(getIntermediatePoint({ from, to, fraction: 1 })).toEqual(to);
    });
});
