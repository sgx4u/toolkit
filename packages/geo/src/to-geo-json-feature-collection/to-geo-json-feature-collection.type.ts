import type { GeoJsonPositionType } from "../types/geo-json.type.js";
import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link toGeoJsonFeatureCollection}. */
export type ToGeoJsonFeatureCollectionArgumentsType<Item, Properties> = {
    /** The records to show, such as shops. */
    items: readonly Item[];
    /** Gives where an item is. */
    getCoordinate: (item: Item) => CoordinateType;
    /**
     * Gives the data a feature carries, for popups and styling. `undefined`
     * gives an empty object.
     *
     * @defaultValue an empty object for every item
     */
    getProperties?: (item: Item) => Properties;
    /**
     * Gives the id of a feature. `undefined` leaves it out.
     *
     * @defaultValue no ids
     */
    getId?: (item: Item) => string | number | undefined;
};

/** A GeoJSON collection of points with their data. */
export type GeoJsonFeatureCollectionType<Properties> = {
    /** Always `"FeatureCollection"`. */
    type: "FeatureCollection";
    /** One point for each item, in order. */
    features: {
        /** Always `"Feature"`. */
        type: "Feature";
        /** Id of the feature, when one was given. */
        id?: string | number;
        /** Where it is. */
        geometry: { type: "Point"; coordinates: GeoJsonPositionType };
        /** Its data. */
        properties: Properties;
    }[];
};
