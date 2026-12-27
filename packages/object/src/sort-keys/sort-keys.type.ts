/** The arguments of `sortKeys`. */
export type SortKeysArgumentsType<Source extends object> = {
    /** The object to copy. */
    object: Source;
    /**
     * Whether the keys of nested plain objects, also inside arrays, are sorted too.
     *
     * @defaultValue `false`
     */
    deep?: boolean;
};
