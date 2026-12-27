/** Arguments for {@link getRetryAfter}. */
export type GetRetryAfterArgumentsType = {
    /** The `Retry-After` value: seconds or an HTTP date. */
    value: string;
    /**
     * The current time in milliseconds since the Unix epoch, for a date.
     *
     * @defaultValue Date.now()
     */
    now?: number;
};
