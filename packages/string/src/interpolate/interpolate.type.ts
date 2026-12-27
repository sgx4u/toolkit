/** Which braces `interpolate` treats as a placeholder. */
export type InterpolatePatternType = "curly" | "double-curly";

/**
 * What `interpolate` writes when a key is not an own property of `values`, or
 * its value is `undefined` or `null`.
 */
export type InterpolateMissingType = "empty" | "keep";

export type InterpolateArgumentsType = {
    /** The template that contains placeholders. */
    template: string;
    /**
     * Own properties used to fill placeholders.
     *
     * Keys are matched exactly, and a dotted key such as `user.name` reads
     * into nested values. Inherited properties are not used. A value of
     * `undefined` or `null` counts as missing.
     */
    values: Record<string, unknown>;
    /**
     * `"curly"` matches `{name}`. `"double-curly"` matches `{{name}}`.
     *
     * @defaultValue `"curly"`
     */
    pattern?: InterpolatePatternType;
    /**
     * `"empty"` replaces a missing key with `""`. `"keep"` leaves the
     * placeholder text in the result.
     *
     * @defaultValue `"empty"`
     */
    missing?: InterpolateMissingType;
};
