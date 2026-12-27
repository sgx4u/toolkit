import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link findNearest}. */
export type FindNearestArgumentsType<Item> = {
    /** The things to choose from, such as shops. */
    items: readonly Item[];
    /** The place to measure from. */
    coordinate: CoordinateType;
    /** Gives where an item is. */
    getCoordinate: (item: Item) => CoordinateType;
    /**
     * Unit of the distance in the result.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};

/** An item with how far it is from a place. */
export type ItemDistanceType<Item> = {
    /** The item as given. */
    item: Item;
    /** Great-circle distance from the place. */
    distance: number;
};
