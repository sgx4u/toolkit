import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link simplifyPath}. */
export type SimplifyPathArgumentsType<Item extends CoordinateType> = {
    /** The points of the path in order. Extra fields, such as a time, stay. */
    path: readonly Item[];
    /**
     * The farthest a removed point may be from the result, in `unit`. 0 or
     * more.
     */
    tolerance: number;
    /**
     * Unit of `tolerance`.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};
