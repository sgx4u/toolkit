export type GetProportionIntervalArgumentsType = {
    /** How many of the trials succeeded, a whole number from 0 through `total`. */
    successes: number;
    /** How many trials there were, a whole number of at least 0. */
    total: number;
    /**
     * How sure the interval is to hold the true proportion, above 0 and below 1.
     *
     * @defaultValue `0.95`
     */
    confidence?: number;
};

/** A range for a proportion, with both ends from 0 through 1. */
export type ProportionIntervalType = {
    /** The low end of the range. */
    lower: number;
    /** The high end of the range. */
    upper: number;
};
