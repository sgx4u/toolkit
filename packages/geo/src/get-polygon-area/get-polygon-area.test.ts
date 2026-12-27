import { describe, expect, it } from "vitest";
import { getPolygonArea } from "./get-polygon-area.js";

const radius = 6_371_008.8;
const sphere = 4 * Math.PI * radius ** 2;
const ring = (corners: [number, number][]) =>
    corners.map(([latitude, longitude]) => ({ latitude, longitude }));
const square = (west: number, size: number) =>
    ring([
        [0, west],
        [0, west + size],
        [size, west + size],
        [size, west],
    ]);

describe("getPolygonArea", () => {
    it("measures an eighth of the earth", () => {
        const eighth = ring([
            [0, 0],
            [0, 90],
            [90, 0],
        ]);

        expect(getPolygonArea(eighth) / sphere).toBeCloseTo(1 / 8, 6);
        expect(getPolygonArea([...eighth].reverse()) / sphere).toBeCloseTo(
            1 / 8,
            6,
        );
    });

    it("measures a small square, closed or not", () => {
        const side = (radius * Math.PI) / 180 / 100;
        const small = square(10, 0.01);

        expect(getPolygonArea(small) / side ** 2).toBeCloseTo(1, 6);
        expect(getPolygonArea([...small, small[0]!])).toBeCloseTo(
            getPolygonArea(small),
            3,
        );
    });

    it("is the same across the antimeridian", () => {
        expect(getPolygonArea(square(179.5, 1))).toBeCloseTo(
            getPolygonArea(square(0, 1)),
            0,
        );
    });

    it("measures the cap round a pole", () => {
        for (const latitude of [80, -80]) {
            const cap = Array.from({ length: 3600 }, (_, index) => ({
                latitude,
                longitude: index / 10 - 180,
            }));
            const exact =
                2 *
                Math.PI *
                radius ** 2 *
                (1 - Math.sin((80 * Math.PI) / 180));

            expect(getPolygonArea(cap) / exact).toBeCloseTo(1, 4);
        }
    });

    it("takes holes off and adds polygons", () => {
        const outline = square(0, 2);
        const hole = square(0.5, 1);
        const whole = getPolygonArea(outline) - getPolygonArea(hole);

        expect(getPolygonArea([outline, hole])).toBeCloseTo(whole, 3);
        expect(getPolygonArea([[outline, hole], [hole]])).toBeCloseTo(
            getPolygonArea(outline),
            3,
        );
    });

    it("is 0 for no area", () => {
        expect(getPolygonArea([])).toBe(0);
        expect(getPolygonArea([[]])).toBe(0);
        expect(getPolygonArea(square(0, 1).slice(0, 2))).toBe(0);
    });

    it("refuses a bad corner", () => {
        expect(() => getPolygonArea(ring([[91, 0]]))).toThrow(
            "getPolygonArea: polygon[0].latitude",
        );
    });

    it("skips an empty polygon wherever it is", () => {
        const corners = square(0, 1);

        expect(getPolygonArea([[], [corners]])).toBe(getPolygonArea(corners));
        expect(getPolygonArea([[], []])).toBe(0);
    });

    it("names the bad corner of a hole and of a later polygon", () => {
        const outline = square(0, 2);
        const hole = ring([
            [0.5, 0.5],
            [99, 1],
            [1, 1],
        ]);

        expect(() => getPolygonArea([outline, hole])).toThrow(
            "getPolygonArea: polygon[1][1].latitude",
        );
        expect(() => getPolygonArea([[outline], [outline, hole]])).toThrow(
            "getPolygonArea: polygon[1][1][1].latitude",
        );
    });

    it("measures a band round the earth when it has corners in between", () => {
        const wide = [-180, 0, 180];
        const band = ring([
            ...wide.map((longitude): [number, number] => [0, longitude]),
            ...wide
                .slice()
                .reverse()
                .map((longitude): [number, number] => [90, longitude]),
        ]);

        expect(getPolygonArea(band) / sphere).toBeCloseTo(1 / 2, 6);
    });

    it("measures more than half of the earth", () => {
        const box = (south: number, north: number, reach: number) =>
            ring([
                [south, -reach],
                [south, 0],
                [south, reach],
                [north, reach],
                [north, 0],
                [north, -reach],
            ]);

        expect(getPolygonArea(box(-90, 90, 180)) / sphere).toBeCloseTo(1, 6);
        expect(getPolygonArea(box(-90, 90, 170)) / sphere).toBeCloseTo(
            340 / 360,
            6,
        );
    });

    it("takes the smaller part for a ring round a pole", () => {
        for (const sign of [1, -1]) {
            const cap = ring([
                [-1 * sign, 0],
                [20 * sign, 120],
                [20 * sign, -120],
            ]);

            expect(getPolygonArea(cap)).toBeLessThan(sphere / 2);
        }
    });

    it("never goes below 0 for a hole larger than its outline", () => {
        expect(getPolygonArea([square(0, 1), square(0, 2)])).toBe(0);
    });
});
