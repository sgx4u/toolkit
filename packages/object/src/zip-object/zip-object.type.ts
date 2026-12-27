/** The arguments of `zipObject`. */
export type ZipObjectArgumentsType<Value> = {
    /** The keys of the object. */
    keys: readonly string[];
    /** The value for the key at the same position. */
    values: readonly Value[];
};
