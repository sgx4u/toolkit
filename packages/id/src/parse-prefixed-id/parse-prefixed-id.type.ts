/** Arguments of {@link parsePrefixedId}. */
export type ParsePrefixedIdArgumentsType = {
    /** The id to read. */
    text: string;
    /**
     * The prefix the id must have, without the underscore after it, such as
     * `user`. Without it any prefix is taken.
     */
    prefix?: string;
};

/** The parts of a prefixed id. */
export type PrefixedIdType = {
    /** The text before the last underscore. */
    prefix: string;
    /** The letters and digits after it. */
    body: string;
};
