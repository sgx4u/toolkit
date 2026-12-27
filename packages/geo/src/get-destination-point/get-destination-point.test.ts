import { describe, expect, it } from "vitest";
import { getBearing } from "../get-bearing/get-bearing.js";
import { getDistance } from "../get-distance/get-distance.js";
import { getDestinationPoint } from "./get-destination-point.js";

describe("getDestinationPoint", () => {
    it("arrives where the bearing and the distance point", () => {
        for (let turn = 1; turn <= 300; turn += 1) {
            const from = {
                latitude: ((turn * 0.618034) % 1) * 180 - 90,
                longitude: ((turn * 0.414214) % 1) * 360 - 180,
            };
            const to = {
                latitude: ((turn * 0.732051) % 1) * 180 - 90,
                longitude: ((turn * 0.236068) % 1) * 360 - 180,
            };
            const reached = getDestinationPoint({
                from,
                bearing: getBearing({ from, to }),
                distance: getDistance({ from, to }),
            });

            expect(getDistance({ from: reached, to })).toBeLessThan(0.1);
        }
    });

    it("agrees with the bearing at a pole", () => {
        const from = { latitude: 90, longitude: 25 };
        const to = { latitude: 10, longitude: -100 };
        const reached = getDestinationPoint({
            from,
            bearing: getBearing({ from, to }),
            distance: getDistance({ from, to }),
        });

        expect(reached.latitude).toBeCloseTo(10, 9);
        expect(reached.longitude).toBeCloseTo(-100, 9);
    });

    it("keeps going round past a whole lap", () => {
        const reached = getDestinationPoint({
            from: { latitude: 0, longitude: 0 },
            bearing: 90,
            distance: 3 * 40_030.2288840718 + 111.1950802335329,
            unit: "kilometer",
        });

        expect(reached.latitude).toBeCloseTo(0, 9);
        expect(reached.longitude).toBeCloseTo(1, 9);
    });

    it("gives the start for no distance", () => {
        const from = { latitude: 12, longitude: 34 };

        expect(getDestinationPoint({ from, bearing: 90, distance: 0 })).toEqual(
            from,
        );
    });

    it.each([
        [Number.NaN, 1, "bearing"],
        [0, -1, "distance"],
        [0, Number.POSITIVE_INFINITY, "distance"],
    ])("refuses bearing %s with distance %s", (bearing, distance, name) => {
        expect(() =>
            getDestinationPoint({
                from: { latitude: 0, longitude: 0 },
                bearing,
                distance,
            }),
        ).toThrow(`getDestinationPoint: ${name}`);
    });
});
