import { describe, expect, it } from "vitest";
import {
    decodeGeohash,
    decodePolyline,
    fromGeoJsonGeometry,
    getGeohashNeighbors,
    parseCoordinate,
} from "./index.js";

/** The most one call may take. */
const budget = 500;

const texts = [
    "1".repeat(100_000),
    "1 ".repeat(50_000),
    "N".repeat(100_000),
    " ".repeat(100_000),
    "~".repeat(100_000),
    "?".repeat(100_000),
    "°'\"".repeat(30_000),
];

const readers: [string, (text: string) => unknown][] = [
    ["parseCoordinate", parseCoordinate],
    ["decodeGeohash", decodeGeohash],
    ["getGeohashNeighbors", getGeohashNeighbors],
    ["decodePolyline", (polyline) => decodePolyline({ polyline })],
    ["fromGeoJsonGeometry", fromGeoJsonGeometry],
];

describe("hostile input", () => {
    it.each(readers)("%s finishes long text in time", (_, read) => {
        for (const text of texts) {
            const started = performance.now();
            read(text);

            expect(performance.now() - started).toBeLessThan(budget);
        }
    });

    it("reads a geometry of 100,000 positions", () => {
        const coordinates = Array.from({ length: 100_000 }, () => [0, 0]);

        expect(
            fromGeoJsonGeometry({ type: "LineString", coordinates }),
        ).toBeDefined();
    });
});
