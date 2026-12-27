/** A `Headers` object, or a plain record such as Node's request headers. */
export type HeaderSourceType =
    Headers | Readonly<Record<string, string | readonly string[] | undefined>>;

/** Arguments for {@link getRateLimitReset}. */
export type GetRateLimitResetArgumentsType = {
    /** The headers of the response. A name in a record may use any case. */
    headers: HeaderSourceType;
    /**
     * The current time in milliseconds since the Unix epoch, for a header
     * that names a moment.
     *
     * @defaultValue Date.now()
     */
    now?: number;
};
