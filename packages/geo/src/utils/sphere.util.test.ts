import { describe, expect, it } from "vitest";
import {
    getAngle,
    getShortestTurn,
    getMeanCoordinate,
    toCoordinate,
    toVector,
    travel,
} from "./sphere.util.js";

/** A repeatable spread of places over the whole earth. */
function createPlace(turn: number): { latitude: number; longitude: number } {
    return {
        latitude: ((turn * 0.618034) % 1) * 180 - 90,
        longitude: ((turn * 0.414214) % 1) * 360 - 180,
    };
}

describe("vectors", () => {
    it("come back to the same place", () => {
        for (let turn = 0; turn < 200; turn += 1) {
            const place = createPlace(turn + 1);
            const back = toCoordinate(toVector(place));

            expect(back.latitude).toBeCloseTo(place.latitude, 9);
            expect(back.longitude).toBeCloseTo(place.longitude, 9);
        }
    });

    it("cancel out for opposite places", () => {
        expect(
            getMeanCoordinate([
                { latitude: 0, longitude: 0 },
                { latitude: 0, longitude: 180 },
            ]),
        ).toBeUndefined();
    });
});

describe("travel", () => {
    it("goes south from the north pole along the named meridian", () => {
        const reached = travel(
            { latitude: 90, longitude: 0 },
            { bearing: 180, angle: Math.PI / 4 },
        );

        expect(reached.latitude).toBeCloseTo(45, 9);
        expect(reached.longitude).toBeCloseTo(0, 9);
    });

    it("reaches the opposite place after half a turn", () => {
        const start = { latitude: 12, longitude: 34 };
        const reached = travel(start, { bearing: 77, angle: Math.PI });

        expect(getAngle(start, reached)).toBeCloseTo(Math.PI, 7);
    });
});

describe("getShortestTurn", () => {
    it("takes the shorter turn", () => {
        expect(getShortestTurn(350)).toBe(-10);
        expect(getShortestTurn(-350)).toBe(10);
    });
});
