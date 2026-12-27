/** How much of a body has arrived. */
export type BodyProgressType = {
    /** Decoded bytes read so far. */
    loaded: number;
    /**
     * The size the `Content-Length` header declares. It is `undefined` for a
     * header that is missing or not a whole number, for a body with a
     * `Content-Encoding`, and from the moment `loaded` passes it.
     */
    total: number | undefined;
};

/** Arguments for {@link readBodyBytes}. */
export type ReadBodyBytesArgumentsType = {
    /** The response or request whose body is read. */
    body: Request | Response;
    /**
     * The most decoded bytes the body may hold, 0 or more. `Infinity` sets no
     * limit.
     *
     * @defaultValue 104857600 (100 MiB)
     */
    maximumSize?: number;
    /**
     * Called after each chunk that arrives. It is not awaited, so an async one
     * must handle its own rejection.
     */
    onProgress?: (progress: BodyProgressType) => void;
    /** Stops the reading: the call rejects with the abort reason. */
    signal?: AbortSignal;
};
