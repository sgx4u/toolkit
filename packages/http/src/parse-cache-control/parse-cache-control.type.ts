/** The directives of a `Cache-Control` header. Times are seconds. */
export type CacheControlType = {
    /** `max-age`: how long the answer stays fresh. */
    maxAge?: number;
    /** `s-maxage`: the same, for shared caches such as a CDN. */
    sharedMaxAge?: number;
    /** `stale-while-revalidate`: serve stale while fetching again. */
    staleWhileRevalidate?: number;
    /** `stale-if-error`: serve stale when fetching fails. */
    staleIfError?: number;
    /** `max-stale`: how stale the client accepts; `Infinity` for any age. */
    maxStale?: number;
    /** `min-fresh`: how long the client wants the answer to stay fresh. */
    minFresh?: number;
    /** `public`: any cache may keep it. */
    isPublic?: boolean;
    /** `private`: only the browser may keep it. */
    isPrivate?: boolean;
    /** `no-cache`: ask the server again before each use. */
    isNoCache?: boolean;
    /** `no-store`: keep no copy. */
    isNoStore?: boolean;
    /** `no-transform`: do not change the body. */
    isNoTransform?: boolean;
    /** `must-revalidate`: never serve it stale. */
    isMustRevalidate?: boolean;
    /** `proxy-revalidate`: the same, for shared caches. */
    isProxyRevalidate?: boolean;
    /** `must-understand`: keep it only when the status is understood. */
    isMustUnderstand?: boolean;
    /** `immutable`: the body does not change while fresh. */
    isImmutable?: boolean;
    /** `only-if-cached`: the client wants a cached answer only. */
    isOnlyIfCached?: boolean;
};
