/** The arguments of `queryJson`. */
export type QueryJsonArgumentsType = {
    /** The JSON data to search. */
    document: unknown;
    /** A JSONPath query (RFC 9535), such as `$.items[?@.price < 10].name`. */
    path: string;
};

/** One value a query selects, and where it is. */
export type QueryJsonMatchType = {
    /** The value in the document itself, not a copy. */
    value: unknown;
    /** The JSON Pointer (RFC 6901) of the value. */
    pointer: string;
};
