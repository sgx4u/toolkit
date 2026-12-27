import type { BoundingBoxType } from "../types/geo.type.js";

/** Arguments of {@link doBoundingBoxesIntersect}. */
export type DoBoundingBoxesIntersectArgumentsType = {
    /** One box. */
    first: BoundingBoxType;
    /** The other box. */
    second: BoundingBoxType;
};
