/** The arguments of `convertKeys`. */
export type ConvertKeysArgumentsType = {
    /** The object or array to copy. */
    object: object;
    /** Returns the new name of a key. */
    convert: (key: string) => string;
    /**
     * Whether keys of nested plain objects, also inside arrays, are converted too.
     *
     * @defaultValue `false`
     */
    deep?: boolean;
};
