import { readItems } from "../utils/item.util.js";
import type {
    GeoJsonFeatureCollectionType,
    ToGeoJsonFeatureCollectionArgumentsType,
} from "./to-geo-json-feature-collection.type.js";

/**
 * Writes records as a GeoJSON `FeatureCollection` of points, the form map
 * libraries such as MapLibre, Mapbox, Leaflet and Google Maps load.
 *
 * Positions are `[longitude, latitude]`. No items give an empty collection.
 *
 * @throws {RangeError} When the coordinate of an item is not a coordinate.
 * @example
 * toGeoJsonFeatureCollection({ items: [{ name: "Tower", latitude: 48.8584, longitude: 2.2945 }], getCoordinate: (place) => place, getProperties: (place) => ({ name: place.name }) }) // { type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [2.2945, 48.8584] }, properties: { name: "Tower" } }] }
 * @see {@link toGeoJsonPolygon} Writes an area.
 */
export function toGeoJsonFeatureCollection<
    Item,
    Properties = Record<string, never>,
>({
    items,
    getCoordinate,
    getProperties,
    getId,
}: ToGeoJsonFeatureCollectionArgumentsType<
    Item,
    Properties
>): GeoJsonFeatureCollectionType<Properties> {
    const features = readItems(items, {
        functionName: "toGeoJsonFeatureCollection",
        getCoordinate,
    }).map(({ item, coordinate }) => {
        const id = getId?.(item);
        const properties = getProperties?.(item);

        return {
            type: "Feature" as const,
            ...(id === undefined ? {} : { id }),
            geometry: {
                type: "Point" as const,
                coordinates: [coordinate.longitude, coordinate.latitude] as [
                    number,
                    number,
                ],
            },
            // A feature must have this member, and JSON leaves `undefined` out.
            properties:
                properties === undefined ? ({} as Properties) : properties,
        };
    });

    return { type: "FeatureCollection", features };
}
