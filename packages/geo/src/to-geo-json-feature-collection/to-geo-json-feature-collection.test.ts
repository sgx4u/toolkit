import { describe, expect, it } from "vitest";
import { toGeoJsonFeatureCollection } from "./to-geo-json-feature-collection.js";

const getCoordinate = (longitude: number) => ({ latitude: 90, longitude });

describe("toGeoJsonFeatureCollection", () => {
    it("writes ids and properties when asked", () => {
        const collection = toGeoJsonFeatureCollection({
            items: [190, -180],
            getCoordinate,
            getId: (item) => (item > 0 ? item : undefined),
            getProperties: (item) => ({ item }),
        });

        expect(collection.features).toEqual([
            {
                type: "Feature",
                id: 190,
                geometry: { type: "Point", coordinates: [-170, 90] },
                properties: { item: 190 },
            },
            {
                type: "Feature",
                geometry: { type: "Point", coordinates: [-180, 90] },
                properties: { item: -180 },
            },
        ]);
    });

    it("gives empty properties and an empty collection", () => {
        expect(
            toGeoJsonFeatureCollection({ items: [0], getCoordinate })
                .features[0]!.properties,
        ).toEqual({});
        expect(
            toGeoJsonFeatureCollection({ items: [], getCoordinate }),
        ).toEqual({ type: "FeatureCollection", features: [] });
    });

    it("writes the properties of every feature, also when an item has none", () => {
        const items: { info?: { name: string } | null }[] = [
            {},
            { info: null },
            { info: { name: "Tower" } },
        ];
        const { features } = toGeoJsonFeatureCollection({
            items,
            getCoordinate: () => ({ latitude: 0, longitude: 0 }),
            getProperties: ({ info }) => info,
        });

        expect(features.map(({ properties }) => properties)).toEqual([
            {},
            null,
            { name: "Tower" },
        ]);
    });

    it("refuses a bad coordinate", () => {
        expect(() =>
            toGeoJsonFeatureCollection({
                items: [Number.NaN],
                getCoordinate,
            }),
        ).toThrow("toGeoJsonFeatureCollection: items[0].longitude");
    });
});
