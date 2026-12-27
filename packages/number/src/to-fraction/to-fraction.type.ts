/** A fraction in lowest terms. The sign is on the numerator. */
export type FractionType = {
    /** The number of parts. */
    numerator: number;
    /** The number of parts in one. */
    denominator: number;
};

export type ToFractionArgumentsType = {
    /** The number to write as a fraction. */
    value: number;
    /**
     * The largest denominator allowed.
     *
     * @defaultValue `10_000`
     */
    maximumDenominator?: number;
};
