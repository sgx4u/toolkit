export type InterpolateAngleArgumentsType = {
    /** The angle at amount 0. */
    start: number;
    /** The angle at amount 1. */
    end: number;
    /** How far to turn from `start` towards `end`. */
    amount: number;
    /**
     * The unit of the angles.
     *
     * @defaultValue `"radians"`
     */
    unit?: "radians" | "degrees";
};
