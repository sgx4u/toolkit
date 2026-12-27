/**
 * The template accepts `%%`, `%s`, `%d`, `%i`, `%f` and `%j`, numbered
 * forms such as `%1$s`, a width, the flags `-`, `0`, `+` and space, and a
 * precision on `%f` and `%s`.
 */
export type FormatSprintfArgumentsType = {
    /** The template that contains `%` specifiers. */
    template: string;
    /**
     * Arguments consumed by unnumbered specifiers and selected by
     * numbered ones.
     */
    values: readonly unknown[];
};
