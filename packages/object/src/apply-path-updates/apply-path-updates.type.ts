/** The arguments of `applyPathUpdates`. */
export type ApplyPathUpdatesArgumentsType<Source extends object> = {
    /** The object or array to copy. */
    object: Source;
    /** The values to write, keyed by path text. */
    updates: object;
};
