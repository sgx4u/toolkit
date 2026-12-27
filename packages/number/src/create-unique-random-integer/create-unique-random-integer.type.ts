export type CreateUniqueRandomIntegerArgumentsType = {
    /** The smallest integer that can come out. */
    lower: number;
    /** The largest integer that can come out. */
    upper: number;
    /**
     * Returns a number from 0 up to, not including, 1.
     *
     * @defaultValue `Math.random`
     */
    random?: () => number;
};
