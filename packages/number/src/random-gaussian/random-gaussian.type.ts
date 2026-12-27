export type RandomGaussianArgumentsType = {
    /**
     * The middle of the bell curve.
     *
     * @defaultValue `0`
     */
    mean?: number;
    /**
     * The spread of the curve, at least 0.
     *
     * @defaultValue `1`
     */
    standardDeviation?: number;
    /**
     * Returns a number from 0 up to, not including, 1.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
};
