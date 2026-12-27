/** A point of the compass rose. */
export type CompassDirectionType =
    | "N"
    | "NNE"
    | "NE"
    | "ENE"
    | "E"
    | "ESE"
    | "SE"
    | "SSE"
    | "S"
    | "SSW"
    | "SW"
    | "WSW"
    | "W"
    | "WNW"
    | "NW"
    | "NNW";

/** Arguments of {@link getCompassDirection}. */
export type GetCompassDirectionArgumentsType = {
    /** Degrees clockwise from north. Any finite number, so -90 is west. */
    bearing: number;
    /**
     * How many directions to choose from: 4 (`N`, `E`), 8 (`NE`) or 16
     * (`NNE`).
     *
     * @defaultValue 16
     */
    points?: 4 | 8 | 16;
};
