import { describe, expect, it } from "vitest";
import { getGeohashNeighbors } from "./get-geohash-neighbors.js";

describe("getGeohashNeighbors", () => {
    it("matches the neighbors of a published geohash", () => {
        // The example of the ngeohash library.
        expect(Object.values(getGeohashNeighbors("dqcjq")!)).toEqual([
            "dqcjw",
            "dqcjx",
            "dqcjr",
            "dqcjp",
            "dqcjn",
            "dqcjj",
            "dqcjm",
            "dqcjt",
        ]);
    });

    it("wraps over the antimeridian", () => {
        expect(getGeohashNeighbors("xbpb")!.east).toBe("8000");
        expect(getGeohashNeighbors("8000")!.west).toBe("xbpb");
    });

    it("has nothing beyond a pole", () => {
        expect(getGeohashNeighbors("zzzz")).toMatchObject({
            north: undefined,
            northEast: undefined,
            northWest: undefined,
            east: "bpbp",
        });
        expect(getGeohashNeighbors("0000")).toMatchObject({
            south: undefined,
            southEast: undefined,
            southWest: undefined,
        });
    });

    it("gives undefined for text that is not a geohash", () => {
        expect(getGeohashNeighbors("a")).toBeUndefined();
    });
});
