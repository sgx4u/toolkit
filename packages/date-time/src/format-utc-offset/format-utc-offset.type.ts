/** How a UTC offset is written. */
export type FormatUtcOffsetOptionsType = {
    /**
     * `extended` is `+05:30`, `basic` is `+0530`, and `short` drops a leading
     * zero.
     *
     * @defaultValue `"extended"`
     */
    style?: "extended" | "basic" | "short";
    /**
     * Whether a zero offset is `Z`.
     *
     * @defaultValue `false`
     */
    useZForZero?: boolean;
};

export type FormatUtcOffsetArgumentsType = FormatUtcOffsetOptionsType & {
    /**
     * Minutes east of UTC. A fraction is rounded to the nearest minute.
     */
    offsetMinutes: number;
};
