import { describe, expect, it } from "vitest";
import { isFreshRequest } from "./is-fresh-request.js";

const lastModified = new Date("2026-11-26T22:00:00.000Z");
const same = "Thu, 26 Nov 2026 22:00:00 GMT";

describe("isFreshRequest", () => {
    it.each<[Record<string, string>, boolean]>([
        [{ "if-none-match": '"a,b", "v1"' }, true],
        [{ "if-none-match": 'W/"v1"' }, true],
        [{ "If-None-Match": "*" }, true],
        [{ "if-none-match": '"v2"', "if-modified-since": same }, false],
        [{ "if-modified-since": same }, true],
        [{ "if-modified-since": "Thu, 26 Nov 2026 21:59:59 GMT" }, false],
        [{ "if-modified-since": "soon" }, false],
        [{ "if-none-match": '"v1"', "cache-control": "no-cache" }, false],
        [{}, false],
    ])("answers %o", (headers, expected) => {
        expect(isFreshRequest({ headers, etag: 'W/"v1"', lastModified })).toBe(
            expected,
        );
        expect(
            isFreshRequest({
                headers: new Headers(headers),
                etag: '"v1"',
                lastModified,
            }),
        ).toBe(expected);
    });

    it("gives false with nothing to compare", () => {
        expect(isFreshRequest({ headers: { "if-none-match": '"v1"' } })).toBe(
            false,
        );
        expect(isFreshRequest({ headers: { "if-modified-since": same } })).toBe(
            false,
        );
        expect(
            isFreshRequest({
                headers: { "if-modified-since": same },
                lastModified: new Date("nope"),
            }),
        ).toBe(false);
    });
});
