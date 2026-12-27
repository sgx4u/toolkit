import { describe, expect, it } from "vitest";
import { parseCacheControl } from "../parse-cache-control/parse-cache-control.js";
import { formatCacheControl } from "./format-cache-control.js";

describe("formatCacheControl", () => {
    it("writes what parseCacheControl reads", () => {
        const directives = Object.freeze({
            isPrivate: true,
            isNoCache: true,
            maxAge: 0,
            sharedMaxAge: 60,
            maxStale: Number.POSITIVE_INFINITY,
            staleWhileRevalidate: 30,
            isMustRevalidate: true,
        });

        expect(parseCacheControl(formatCacheControl(directives)!)).toEqual(
            directives,
        );
    });

    it("skips false flags", () => {
        expect(formatCacheControl({ isNoStore: false, maxStale: 5 })).toBe(
            "max-stale=5",
        );
    });

    it.each([
        { maxAge: -1 },
        { maxAge: 1.5 },
        { maxAge: Number.NaN },
        { maxAge: Number.POSITIVE_INFINITY },
    ])("gives undefined for %o", (directives) => {
        expect(formatCacheControl(directives)).toBeUndefined();
    });
});
