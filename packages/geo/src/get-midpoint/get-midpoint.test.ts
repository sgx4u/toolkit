import { describe, expect, it } from "vitest";
import { getDistance } from "../get-distance/get-distance.js";
import { getMidpoint } from "./get-midpoint.js";

describe("getMidpoint", () => {
    it("is as far from one end as from the other", () => {
        const from = { latitude: 60, longitude: 175 };
        const to = { latitude: 70, longitude: -150 };
        const middle = getMidpoint({ from, to });

        expect(getDistance({ from, to: middle })).toBeCloseTo(
            getDistance({ from: middle, to }),
            4,
        );
    });

    it("lies over the pole for places opposite in longitude", () => {
        const middle = getMidpoint({
            from: { latitude: 80, longitude: 0 },
            to: { latitude: 80, longitude: 180 },
        });

        expect(middle.latitude).toBeCloseTo(90, 9);
    });

    it("refuses a bad coordinate in its own name", () => {
        expect(() =>
            getMidpoint({
                from: { latitude: 91, longitude: 0 },
                to: { latitude: 0, longitude: 0 },
            }),
        ).toThrow("getMidpoint: from.latitude");
    });
});
