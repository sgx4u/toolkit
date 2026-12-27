import type { CoordinateType } from "../types/geo.type.js";

/** Arguments of {@link formatCoordinate}. */
export type FormatCoordinateArgumentsType = {
    /** The place to write. */
    coordinate: CoordinateType;
    /**
     * `"decimal"` for signed degrees, `"degreesMinutesSeconds"` for degrees,
     * minutes, seconds and a hemisphere letter.
     *
     * @defaultValue `"decimal"`
     */
    format?: "decimal" | "degreesMinutesSeconds";
    /**
     * Decimal places of the degrees, or of the seconds, from 0 to 10.
     *
     * @defaultValue 6 for `"decimal"`, 1 for `"degreesMinutesSeconds"`
     */
    precision?: number;
};
