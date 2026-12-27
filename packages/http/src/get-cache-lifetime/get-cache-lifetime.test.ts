import { afterEach, describe, expect, it, vi } from "vitest";
import { getCacheLifetime } from "./get-cache-lifetime.js";

const date = "Thu, 26 Nov 2026 22:00:00 GMT";
const hourLater = "Thu, 26 Nov 2026 23:00:00 GMT";
const now = Date.parse("2026-11-26T22:00:00.000Z");

type Case = [Record<string, string>, number | undefined, number | undefined];

describe("getCacheLifetime", () => {
    afterEach(() => vi.useRealTimers());

    // The record, the answer of a private cache and of a shared one.
    it.each<Case>([
        [{}, undefined, undefined],
        [{ "cache-control": "public, must-revalidate" }, undefined, undefined],
        [{ "last-modified": date, date }, undefined, undefined],
        [{ "cache-control": "max-age=3600" }, 3_600_000, 3_600_000],
        [{ "Cache-Control": 'Max-Age = "60"' }, 60_000, 60_000],
        [{ "cache-control": "max-age=3600", age: "600" }, 3_000_000, 3_000_000],
        [{ "cache-control": "max-age=60", age: "600" }, 0, 0],
        [{ "cache-control": "max-age=60", age: "10, 50" }, 50_000, 50_000],
        [{ "cache-control": "max-age=60", age: "soon" }, 60_000, 60_000],
        [{ "cache-control": "max-age=60", age: "-5" }, 60_000, 60_000],
        [{ "cache-control": "max-age=0" }, 0, 0],
        [{ "cache-control": "max-age=abc" }, 0, 0],
        [{ "cache-control": "max-age=-1" }, 0, 0],
        [{ "cache-control": "max-age=1.5" }, 0, 0],
        [{ "cache-control": "max-age" }, 0, 0],
        [{ "cache-control": "max-age=x, max-age=60" }, 0, 0],
        [{ "cache-control": "max-age=60, max-age=x" }, 60_000, 60_000],
        [{ "cache-control": "max-age=x", expires: hourLater, date }, 0, 0],
        [{ "cache-control": "max-age=10, s-maxage=60" }, 10_000, 60_000],
        [{ "cache-control": "s-maxage=60" }, undefined, 60_000],
        [{ "cache-control": "max-age=10, s-maxage=x" }, 10_000, 0],
        [{ "cache-control": "no-store, max-age=60" }, 0, 0],
        [{ "cache-control": "no-cache, max-age=60" }, 0, 0],
        [{ "cache-control": "private, max-age=60" }, 60_000, 0],
        [{ "cache-control": "private" }, undefined, 0],
        [{ "cache-control": "max-age=60", vary: "*" }, 0, 0],
        [{ vary: "Origin, *" }, 0, 0],
        [
            { "cache-control": "max-age=60", vary: "Accept-Encoding" },
            60_000,
            60_000,
        ],
        [
            { "cache-control": "max-age=999999999999" },
            2_147_483_648_000,
            2_147_483_648_000,
        ],
        [{ expires: hourLater, date }, 3_600_000, 3_600_000],
        [{ expires: hourLater, date, age: "600" }, 3_000_000, 3_000_000],
        [{ expires: date, date: hourLater }, 0, 0],
        [{ expires: hourLater }, 3_600_000, 3_600_000],
        [{ expires: hourLater, date: "yesterday" }, 3_600_000, 3_600_000],
        [{ expires: "0", date }, 0, 0],
        [{ expires: "-1" }, 0, 0],
        [{ expires: "" }, 0, 0],
        [{ expires: "0", "cache-control": "max-age=60" }, 60_000, 60_000],
        [{ expires: hourLater, date, "cache-control": "max-age=0" }, 0, 0],
    ])("reads %o", (headers, inBrowser, inShared) => {
        for (const source of [headers, new Headers(headers)]) {
            expect(getCacheLifetime({ headers: source, now })).toBe(inBrowser);
            expect(
                getCacheLifetime({ headers: source, isShared: true, now }),
            ).toBe(inShared);
        }
    });

    it("measures Expires against Date, not against a wrong clock", () => {
        const headers = { expires: hourLater, date };
        expect(getCacheLifetime({ headers, now: 0 })).toBe(3_600_000);
    });

    it("uses the clock when Date and now are left out", () => {
        vi.useFakeTimers({ now });
        expect(getCacheLifetime({ headers: { expires: hourLater } })).toBe(
            3_600_000,
        );
    });

    it("joins the lists of a record", () => {
        const headers = Object.freeze({
            "cache-control": ["max-age=60", "no-store"],
        });
        expect(getCacheLifetime({ headers })).toBe(0);
    });

    it("gives 0 when it needs a clock that is not a number", () => {
        expect(
            getCacheLifetime({
                headers: { expires: "Thu, 26 Nov 2026 22:00:00 GMT" },
                now: Number.NaN,
            }),
        ).toBe(0);
    });
});
