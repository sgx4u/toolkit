export type CreateRangeArgumentsType = {
    /**
     * First value.
     *
     * @defaultValue `0`
     */
    start?: number;
    /**
     * Where the range stops. It is excluded unless `inclusive` is `true`.
     */
    end: number;
    /**
     * Distance between values, a number that is not `0`. A negative step counts
     * down.
     *
     * @defaultValue `1`
     */
    step?: number;
    /**
     * Whether `end` is part of the range when a step lands on it.
     *
     * @defaultValue `false`
     */
    inclusive?: boolean;
};
