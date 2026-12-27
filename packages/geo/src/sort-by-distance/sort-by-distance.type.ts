import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link sortByDistance}. */
export type SortByDistanceArgumentsType<Item> = {
    /** The things to order, such as shops. */
    items: readonly Item[];
    /** The place to measure from. */
    coordinate: CoordinateType;
    /** Gives where an item is. */
    getCoordinate: (item: Item) => CoordinateType;
    /**
     * Leave out items farther than this, in `unit`. 0 or more. An item at
     * exactly this distance stays.
     *
     * @defaultValue no limit
     */
    maximumDistance?: number;
    /**
     * Unit of `maximumDistance` and of the distances in the result.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};
