export type RandomNumberArgumentsType = {
    /** The smallest number that can come out. */
    lower: number;
    /** The end of the range, which does not come out. */
    upper: number;
    /**
     * Returns a number from 0 up to, not including, 1.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
};
