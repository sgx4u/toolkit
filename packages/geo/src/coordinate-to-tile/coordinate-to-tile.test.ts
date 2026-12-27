import { describe, expect, it } from "vitest";
import { tileToBoundingBox } from "../tile-to-bounding-box/tile-to-bounding-box.js";
import { coordinateToTile } from "./coordinate-to-tile.js";

const tile = (latitude: number, longitude: number, zoom: number) =>
    coordinateToTile({ coordinate: { latitude, longitude }, zoom });

describe("coordinateToTile", () => {
    it("matches known tile numbers", () => {
        expect(tile(51.5074, -0.1278, 10)).toEqual({
            x: 511,
            y: 340,
            zoom: 10,
        });
        // From the tests of Mapbox tilebelt.
        expect(tile(38.91326516559442, -77.03239381313323, 10)).toEqual({
            x: 292,
            y: 391,
            zoom: 10,
        });
        expect(tile(0, 0, 10)).toEqual({ x: 512, y: 512, zoom: 10 });
    });

    it("holds the poles and longitude 180 to the edge tiles", () => {
        expect(tile(90, 180, 2)).toEqual({ x: 3, y: 0, zoom: 2 });
        expect(tile(-90, -180, 2)).toEqual({ x: 0, y: 3, zoom: 2 });
        expect(tile(12, 34, 0)).toEqual({ x: 0, y: 0, zoom: 0 });
    });

    it("gives a tile whose box holds the place", () => {
        for (let turn = 1; turn <= 300; turn += 1) {
            const latitude = ((turn * 0.618034) % 1) * 170 - 85;
            const longitude = ((turn * 0.414214) % 1) * 360 - 180;
            const box = tileToBoundingBox(tile(latitude, longitude, turn % 31));

            expect(latitude).toBeGreaterThanOrEqual(box.south);
            expect(latitude).toBeLessThanOrEqual(box.north);
            expect(longitude).toBeGreaterThanOrEqual(box.west);
            expect(longitude).toBeLessThanOrEqual(box.east);
        }
    });

    it.each([-1, 31, 1.5])("refuses the zoom %s", (zoom) => {
        expect(() => tile(0, 0, zoom)).toThrow("coordinateToTile: zoom");
    });
});
