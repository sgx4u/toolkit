import { describe, expect, it } from "vitest";
import { flattenRing, readPolygons } from "./polygon.util.js";

const corner = { latitude: 0, longitude: 0 };

describe("readPolygons", () => {
    it("reads each of the three shapes", () => {
        expect(readPolygons([], "test")).toEqual([]);
        expect(readPolygons([corner], "test")).toEqual([[[corner]]]);
        expect(readPolygons([[corner]], "test")).toEqual([[[corner]]]);
        expect(readPolygons([[[corner]]], "test")).toEqual([[[corner]]]);
    });

    it("reads the shape past empty entries", () => {
        expect(readPolygons([[], [[corner]]], "test")).toEqual([
            [],
            [[corner]],
        ]);
        expect(readPolygons([[], [corner]], "test")).toEqual([[[], [corner]]]);
        expect(readPolygons([[], []], "test")).toEqual([]);
    });
});

describe("flattenRing", () => {
    it("runs on past the antimeridian", () => {
        const ring = [
            { latitude: 0, longitude: 179 },
            { latitude: 1, longitude: -179 },
            { latitude: 0, longitude: -179 },
        ];

        expect(flattenRing(ring).corners.map(({ x }) => x)).toEqual([
            179, 181, 181,
        ]);
        expect(flattenRing(ring).pole).toBeUndefined();
        expect(flattenRing([]).corners).toEqual([]);
    });

    it("closes a ring round a pole through it", () => {
        const ring = [0, 120, -120].map((longitude) => ({
            latitude: -80,
            longitude,
        }));

        expect(flattenRing(ring).pole).toBe(-90);
        expect(flattenRing(ring).corners).toHaveLength(6);
    });
});
