import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link getBearing}. */
export type GetBearingArgumentsType = {
    /** Where you stand. */
    from: CoordinateType;
    /** The place to face. */
    to: CoordinateType;
};
