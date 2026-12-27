/** Arguments for {@link parseRangeHeader}. */
export type ParseRangeHeaderArgumentsType = {
    /** The `Range` header of the request. */
    header: string | null | undefined;
    /** The size of the whole body in bytes: a whole number, 0 or more. */
    size: number;
    /**
     * The `If-Range` header of the request. When it is given and does not name
     * the current body, the range is ignored.
     */
    ifRange?: string | null | undefined;
    /** The `ETag` of the current body, with its quotes, such as `"v1"`. */
    etag?: string | undefined;
    /** When the current body last changed. */
    lastModified?: Date | undefined;
};

/** A range of bytes; both ends are included, counted from 0. */
export type ByteRangeType = {
    /** The first byte. */
    start: number;
    /** The last byte. */
    end: number;
};
