import type { BoundingBoxType, CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link isInBoundingBox}. */
export type IsInBoundingBoxArgumentsType = {
    /** The place to test. */
    coordinate: CoordinateType;
    /** The box. `west` greater than `east` means it crosses the antimeridian. */
    box: BoundingBoxType;
};
