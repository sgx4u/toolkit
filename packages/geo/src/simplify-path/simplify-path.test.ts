import { describe, expect, it } from "vitest";
import { getNearestPointOnPath } from "../get-nearest-point-on-path/get-nearest-point-on-path.js";
import { simplifyPath } from "./simplify-path.js";

describe("simplifyPath", () => {
    it("keeps the corners and the objects", () => {
        const path = [
            { latitude: 0, longitude: 179, time: 1 },
            { latitude: 0, longitude: 180, time: 2 },
            { latitude: 0, longitude: -179, time: 3 },
            { latitude: 1, longitude: -179, time: 4 },
        ];
        const result = simplifyPath({ path, tolerance: 100 });

        expect(result.map(({ time }) => time)).toEqual([1, 3, 4]);
        expect(result[0]).toBe(path[0]);
        expect(path).toHaveLength(4);
    });

    it("keeps every removed point within the tolerance", () => {
        const path = Array.from({ length: 500 }, (_, index) => ({
            latitude: 85 + Math.sin(index / 7),
            longitude: index / 10,
        }));
        const result = simplifyPath({
            path,
            tolerance: 2,
            unit: "kilometer",
        });

        expect(result.length).toBeLessThan(path.length);
        for (const point of path) {
            const found = getNearestPointOnPath({
                coordinate: point,
                path: result,
            })!;

            expect(found.distance).toBeLessThanOrEqual(2000);
        }
    });

    it("returns a copy of a short path", () => {
        const path = [{ latitude: 90, longitude: 0 }];
        const result = simplifyPath({ path, tolerance: 0 });

        expect(result).toEqual(path);
        expect(result).not.toBe(path);
    });

    it("finishes a long zigzag", () => {
        const path = Array.from({ length: 20_000 }, (_, index) => ({
            latitude: (index % 2) / 100,
            longitude: index / 1000,
        }));

        expect(simplifyPath({ path, tolerance: 1 }).length).toBeGreaterThan(
            19_000,
        );
    }, 20_000);

    it("refuses a bad tolerance", () => {
        expect(() => simplifyPath({ path: [], tolerance: -1 })).toThrow(
            "simplifyPath: tolerance",
        );
    });
});
