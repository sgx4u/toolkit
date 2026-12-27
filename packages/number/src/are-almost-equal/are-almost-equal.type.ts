export type AreAlmostEqualArgumentsType = {
    /** The first number. */
    first: number;
    /** The second number. */
    second: number;
    /**
     * Largest difference that still counts as equal, taken as a share of the
     * larger number when that is above 1.
     *
     * @defaultValue `1e-9`
     */
    tolerance?: number;
};
