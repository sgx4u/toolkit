import { describe, expect, it } from "vitest";
import * as geo from "./index.js";

/** A ring no caller may change, as `as const` types it. */
const ring = [
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 2 },
    { latitude: 2, longitude: 2 },
] as const;
const coordinate = { latitude: 0.5, longitude: 1 };
const getCoordinate = (item: (typeof ring)[number]) => item;

/** The type check of this file is the test: a list input must be `readonly`. */
describe("readonly lists", () => {
    it("are taken as a path or as items", () => {
        expect(geo.getPathLength({ path: ring })).toBeGreaterThan(0);
        expect(
            geo.getPointAlongPath({ path: ring, distance: 0 }),
        ).toBeDefined();
        expect(
            geo.getNearestPointOnPath({ coordinate, path: ring }),
        ).toBeDefined();
        expect(geo.simplifyPath({ path: ring, tolerance: 0 })).toEqual(ring);
        expect(geo.encodePolyline({ path: ring })).not.toBe("");
        expect(geo.getBoundingBox(ring)).toBeDefined();
        expect(geo.getCenter(ring)).toBeDefined();

        const items = ring;

        expect(
            geo.findNearest({ items, coordinate, getCoordinate })!.item,
        ).toBe(ring[0]);
        expect(
            geo.sortByDistance({ items, coordinate, getCoordinate }),
        ).toHaveLength(3);
        expect(
            geo.clusterCoordinates({ items, getCoordinate, zoom: 0 }),
        ).toHaveLength(1);
        expect(
            geo.toGeoJsonFeatureCollection({ items, getCoordinate }).features,
        ).toHaveLength(3);
    });

    it("are taken as each shape of a polygon", () => {
        const outline = [ring] as const;
        const several = [outline] as const;

        for (const polygon of [ring, outline, several]) {
            expect(geo.isPointInPolygon({ coordinate, polygon })).toBe(true);
            expect(geo.getPolygonArea(polygon)).toBe(geo.getPolygonArea(ring));
        }
        expect(geo.toGeoJsonPolygon(ring).type).toBe("Polygon");
        expect(geo.toGeoJsonPolygon(several).type).toBe("MultiPolygon");
    });
});
