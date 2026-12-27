export type RemapRangeArgumentsType = {
    /** The number in the source range. */
    value: number;
    /** Start of the source range. */
    fromStart: number;
    /** End of the source range. */
    fromEnd: number;
    /** Start of the target range. */
    toStart: number;
    /** End of the target range. */
    toEnd: number;
    /**
     * Whether a value outside the source range stops at the target bounds.
     *
     * @defaultValue `false`
     */
    clamp?: boolean;
};
