import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link getIntermediatePoint}. */
export type GetIntermediatePointArgumentsType = {
    /** The place at fraction 0. */
    from: CoordinateType;
    /** The place at fraction 1. */
    to: CoordinateType;
    /** Share of the way, from 0 to 1. */
    fraction: number;
};
