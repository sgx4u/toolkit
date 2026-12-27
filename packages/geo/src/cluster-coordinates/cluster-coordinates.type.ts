import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link clusterCoordinates}. */
export type ClusterCoordinatesArgumentsType<Item> = {
    /** The things to group, such as map markers. */
    items: readonly Item[];
    /** Gives where an item is. */
    getCoordinate: (item: Item) => CoordinateType;
    /** Zoom level of the map, from 0 to 30. It may have decimals. */
    zoom: number;
    /**
     * Side of a grid cell in screen pixels, where the whole world is 256 pixels
     * wide at zoom 0. 1 or more.
     *
     * @defaultValue 60
     */
    cellSize?: number;
};

/** The items of one grid cell. */
export type CoordinateClusterType<Item> = {
    /** Centre of the items, where to draw the marker. */
    coordinate: CoordinateType;
    /** The items, in the order given. */
    items: Item[];
};
