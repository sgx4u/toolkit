import type { HeaderSourceType } from "../get-rate-limit-reset/get-rate-limit-reset.type.js";

/** Arguments for {@link getCacheLifetime}. */
export type GetCacheLifetimeArgumentsType = {
    /** The headers of the response. A name in a record may use any case. */
    headers: HeaderSourceType;
    /**
     * `true` for a cache that serves many users, such as a proxy or a server
     * that reuses one answer for all its visitors: `s-maxage` counts and
     * `private` forbids reuse.
     *
     * @defaultValue false
     */
    isShared?: boolean;
    /**
     * The current time in milliseconds since the Unix epoch, for `Expires` in
     * a response with no readable `Date`.
     *
     * @defaultValue Date.now()
     */
    now?: number;
};
