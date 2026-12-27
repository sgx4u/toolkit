import { describe, expect, it } from "vitest";
import { getBearing } from "./get-bearing.js";

const bearing = (a: number, b: number, c: number, d: number): number =>
    getBearing({
        from: { latitude: a, longitude: b },
        to: { latitude: c, longitude: d },
    });

describe("getBearing", () => {
    it("points to the four quarters", () => {
        expect(bearing(0, 0, 1, 0)).toBe(0);
        expect(bearing(0, 0, 0, 1)).toBeCloseTo(90, 9);
        expect(bearing(0, 0, -1, 0)).toBe(180);
        expect(bearing(0, 0, 0, -1)).toBeCloseTo(270, 9);
    });

    it("matches a published bearing", () => {
        // Land's End to John o' Groats, from Movable Type Scripts.
        expect(bearing(50.06639, -5.71472, 58.64389, -3.07)).toBeCloseTo(
            9.1198,
            3,
        );
    });

    it("crosses the antimeridian the short way", () => {
        expect(bearing(0, 179, 0, -179)).toBeCloseTo(90, 9);
    });

    it("leaves a pole along a meridian", () => {
        expect(bearing(90, 0, 0, 30)).toBeCloseTo(150, 9);
        expect(bearing(-90, 0, 0, 30)).toBeCloseTo(30, 9);
        expect(bearing(5, 5, 5, 5)).toBe(0);
    });

    it("refuses a bad coordinate", () => {
        expect(() => bearing(0, Number.NaN, 0, 0)).toThrow(
            "getBearing: from.longitude",
        );
    });

    it("gives 0 for one place written in two ways", () => {
        expect(bearing(0, -180, 0, 180)).toBe(0);
        expect(bearing(0, 180, 0, -180)).toBe(0);
        expect(bearing(12, 540, 12, 180)).toBe(0);
        for (let turn = 1; turn <= 500; turn += 1) {
            const latitude = ((turn * 0.618034) % 1) * 180 - 90;
            const longitude = ((turn * 0.414214) % 1) * 360 - 180;

            expect(
                bearing(latitude, longitude, latitude, longitude + 360),
            ).toBe(0);
            expect(
                bearing(latitude, longitude - 720, latitude, longitude),
            ).toBe(0);
        }
    });

    it("gives 0 to the north pole, never 360", () => {
        for (const longitude of [-50, 0, 50]) {
            const bearing = getBearing({
                from: { latitude: 0, longitude: 0 },
                to: { latitude: 90, longitude },
            });

            expect(bearing).toBeCloseTo(0, 9);
        }
    });
});
