import { describe, expect, it } from "vitest";
import { parseCacheControl } from "./parse-cache-control.js";

describe("parseCacheControl", () => {
    it("reads flags and times", () => {
        expect(
            parseCacheControl(
                'No-Store, private="Set-Cookie, X", max-age="30", max-age=60, max-stale, extension=1',
            ),
        ).toEqual({
            isNoStore: true,
            isPrivate: true,
            maxAge: 30,
            maxStale: Number.POSITIVE_INFINITY,
        });
    });

    it("leaves out bad times and caps huge ones", () => {
        expect(
            parseCacheControl(
                `max-age=-1, s-maxage=1.5, min-fresh, stale-if-error=${"9".repeat(40)}`,
            ),
        ).toEqual({ staleIfError: 2_147_483_648 });
    });
});
