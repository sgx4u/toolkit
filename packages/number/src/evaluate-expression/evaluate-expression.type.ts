export type EvaluateExpressionArgumentsType = {
    /** The arithmetic as written, at most 1000 characters. */
    expression: string;
    /**
     * The value of each name the expression may use. A name is an ASCII letter
     * or `_`, then ASCII letters, digits or `_`, in the same letter case. Only
     * the object's own properties are read, and a value that is not finite
     * cannot be used.
     *
     * @defaultValue `{}`
     */
    variables?: Readonly<Record<string, number>>;
};
