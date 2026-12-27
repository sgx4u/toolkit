import { describe, expect, it } from "vitest";
import { clusterCoordinates } from "./cluster-coordinates.js";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });
const getCoordinate = (place: ReturnType<typeof at>) => place;

describe("clusterCoordinates", () => {
    const items = [at(51.5, -0.12), at(48.85, 2.29), at(51.51, -0.13)];

    it("groups what is close at the zoom level", () => {
        const clusters = clusterCoordinates({ items, getCoordinate, zoom: 5 });

        expect(clusters.map((cluster) => cluster.items.length)).toEqual([2, 1]);
        expect(clusters[0]!.coordinate.latitude).toBeCloseTo(51.505, 3);
        expect(
            clusterCoordinates({ items, getCoordinate, zoom: 18 }),
        ).toHaveLength(3);
        expect(
            clusterCoordinates({
                items,
                getCoordinate,
                zoom: 0,
                cellSize: 256,
            }),
        ).toHaveLength(1);
    });

    it("loses no item at the poles and the antimeridian", () => {
        const edge = [at(90, 180), at(90, -180), at(-90, 0), at(0, 179.9)];
        const clusters = clusterCoordinates({
            items: edge,
            getCoordinate,
            zoom: 3.5,
        });

        expect(clusters.flatMap((cluster) => cluster.items)).toHaveLength(4);
        expect(clusters[0]!.items).toEqual(edge.slice(0, 2));
    });

    it("marks the first place when the places of a cell cancel out", () => {
        const [cluster] = clusterCoordinates({
            items: [at(0, -90), at(0, 90)],
            getCoordinate,
            zoom: 0,
            cellSize: 256,
        });

        expect(cluster!.coordinate).toEqual(at(0, -90));
        expect(cluster!.items).toHaveLength(2);
    });

    it("gives no clusters for no items", () => {
        expect(
            clusterCoordinates({ items: [], getCoordinate, zoom: 1 }),
        ).toEqual([]);
    });

    it.each([
        [-1, 60, "zoom"],
        [31, 60, "zoom"],
        [Number.NaN, 60, "zoom"],
        [1, 0.5, "cellSize"],
        [1, Number.NaN, "cellSize"],
    ])("refuses zoom %s with cell size %s", (zoom, cellSize, name) => {
        expect(() =>
            clusterCoordinates({ items, getCoordinate, zoom, cellSize }),
        ).toThrow(`clusterCoordinates: ${name}`);
    });

    it("keeps places past the south edge of the map in the last row", () => {
        const clusters = clusterCoordinates({
            items: [-85, -85.06, -90].map((latitude) => ({
                latitude,
                longitude: 10,
            })),
            getCoordinate: (marker) => marker,
            zoom: 0,
            cellSize: 64,
        });

        expect(clusters).toHaveLength(1);
    });
});
