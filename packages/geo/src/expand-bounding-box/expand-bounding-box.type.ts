import type { BoundingBoxType, DistanceUnitType } from "../types/geo.type.js";

/** Arguments of {@link expandBoundingBox}. */
export type ExpandBoundingBoxArgumentsType = {
    /** The box to grow. */
    box: BoundingBoxType;
    /** How far to grow each side, in `unit`. 0 or more. */
    distance: number;
    /**
     * Unit of `distance`.
     *
     * @defaultValue `"meter"`
     */
    unit?: DistanceUnitType;
};
