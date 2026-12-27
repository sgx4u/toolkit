import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link getMidpoint}. */
export type GetMidpointArgumentsType = {
    /** One end. */
    from: CoordinateType;
    /** The other end. */
    to: CoordinateType;
};
