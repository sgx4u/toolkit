import { describe, expect, it } from "vitest";
import { projectMercator } from "./mercator.util.js";

describe("projectMercator", () => {
    it("puts the origin in the middle and holds the poles at the edge", () => {
        expect(projectMercator({ latitude: 0, longitude: 0 })).toEqual({
            x: 0.5,
            y: 0.5,
        });
        expect(projectMercator({ latitude: 90, longitude: -180 })).toEqual({
            x: 0,
            y: 0,
        });
        expect(projectMercator({ latitude: -90, longitude: 180 })).toEqual({
            x: 1,
            y: 1,
        });
    });
});
