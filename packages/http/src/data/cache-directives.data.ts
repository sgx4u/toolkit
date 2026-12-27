import type { CacheControlType } from "../parse-cache-control/parse-cache-control.type.js";

/** Each directive with its field, in the order they are written. */
export const cacheDirectives: ReadonlyMap<string, keyof CacheControlType> =
    /* @__PURE__ */ new Map<string, keyof CacheControlType>([
        ["public", "isPublic"],
        ["private", "isPrivate"],
        ["no-cache", "isNoCache"],
        ["no-store", "isNoStore"],
        ["max-age", "maxAge"],
        ["s-maxage", "sharedMaxAge"],
        ["max-stale", "maxStale"],
        ["min-fresh", "minFresh"],
        ["stale-while-revalidate", "staleWhileRevalidate"],
        ["stale-if-error", "staleIfError"],
        ["must-revalidate", "isMustRevalidate"],
        ["proxy-revalidate", "isProxyRevalidate"],
        ["must-understand", "isMustUnderstand"],
        ["no-transform", "isNoTransform"],
        ["immutable", "isImmutable"],
        ["only-if-cached", "isOnlyIfCached"],
    ]);
