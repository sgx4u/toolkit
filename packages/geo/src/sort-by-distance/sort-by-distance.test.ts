import { describe, expect, it } from "vitest";
import { sortByDistance } from "./sort-by-distance.js";

const items = [3, 1, -1, 2];
const getCoordinate = (longitude: number) => ({
    latitude: 0,
    longitude: 180 - Math.abs(longitude),
});
const coordinate = { latitude: 0, longitude: 180 };

describe("sortByDistance", () => {
    it("orders across the antimeridian and keeps ties in order", () => {
        const sorted = sortByDistance({ items, coordinate, getCoordinate });

        expect(sorted.map(({ item }) => item)).toEqual([1, -1, 2, 3]);
        expect(items).toEqual([3, 1, -1, 2]);
    });

    it("keeps only those within the radius, the edge included", () => {
        const two = sortByDistance({ items, coordinate, getCoordinate })[2]!;

        expect(
            sortByDistance({
                items,
                coordinate,
                getCoordinate,
                maximumDistance: two.distance,
            }),
        ).toHaveLength(3);
        expect(
            sortByDistance({
                items,
                coordinate,
                getCoordinate,
                maximumDistance: 0,
            }),
        ).toEqual([]);
    });

    it("refuses a bad radius", () => {
        expect(() =>
            sortByDistance({
                items,
                coordinate,
                getCoordinate,
                maximumDistance: Number.NaN,
            }),
        ).toThrow("sortByDistance: maximumDistance");
    });

    it("measures to a pole, whatever its longitude", () => {
        const sorted = sortByDistance({
            items: [0, 90, 179],
            coordinate: { latitude: 89, longitude: 0 },
            getCoordinate: (longitude) => ({ latitude: 90, longitude }),
        });

        expect(sorted.map(({ item }) => item)).toEqual([0, 90, 179]);
        expect(sorted[0]!.distance).toBeCloseTo(111195.0802, 3);
        expect(sorted[2]!.distance).toBeCloseTo(sorted[0]!.distance, 6);
    });

    it("reads the limit and gives the distances in the unit asked for", () => {
        const sorted = sortByDistance({
            items: [2, 1],
            coordinate: { latitude: 0, longitude: 0 },
            getCoordinate: (longitude) => ({ latitude: 0, longitude }),
            maximumDistance: 150,
            unit: "kilometer",
        });

        expect(sorted.map(({ item }) => item)).toEqual([1]);
        expect(sorted[0]!.distance).toBeCloseTo(111.195, 3);
    });
});
