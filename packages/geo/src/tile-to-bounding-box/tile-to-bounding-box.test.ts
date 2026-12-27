import { describe, expect, it } from "vitest";
import { tileToBoundingBox } from "./tile-to-bounding-box.js";

describe("tileToBoundingBox", () => {
    it("matches the box in the tests of Mapbox tilebelt", () => {
        const box = tileToBoundingBox({ x: 5, y: 10, zoom: 10 });

        expect(box.west).toBeCloseTo(-178.2421875, 10);
        expect(box.south).toBeCloseTo(84.7060489350415, 10);
        expect(box.east).toBeCloseTo(-177.890625, 10);
        expect(box.north).toBeCloseTo(84.7383871209534, 10);
    });

    it("covers the map with one tile at zoom 0", () => {
        const box = tileToBoundingBox({ x: 0, y: 0, zoom: 0 });

        expect(box).toMatchObject({ west: -180, east: 180 });
        expect(box.north).toBeCloseTo(85.0511287798066, 10);
        expect(box.south).toBeCloseTo(-85.0511287798066, 10);
    });

    it.each([
        [{ x: 2, y: 0, zoom: 1 }, "x"],
        [{ x: 0, y: -1, zoom: 1 }, "y"],
        [{ x: 0, y: 0, zoom: 31 }, "zoom"],
    ])("refuses %o", (tile, name) => {
        expect(() => tileToBoundingBox(tile)).toThrow(
            `tileToBoundingBox: ${name}`,
        );
    });
});
