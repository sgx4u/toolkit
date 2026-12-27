import { describe, expect, it } from "vitest";
import { fetchPublicUrl, parsePublicUrl } from "./node.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

/** Short pieces that are repeated up to the hostile length. */
const pieces = [
    "a",
    ".",
    "a.",
    "1.",
    "0",
    "[",
    ":",
    "@",
    "/",
    "?",
    "#",
    "%",
    "%2e",
    "\\",
    " ",
    "\t",
    "é",
    "ß",
];

const urls = pieces.flatMap((piece) => {
    const long = piece.repeat(Math.ceil(hostileLength / piece.length));

    return [long, `http://${long}`, `http://a.test:${long}`];
});

describe("hostile input", () => {
    it.each(urls.map((url) => [url.slice(0, 16), url]))(
        "reads or refuses %j in time",
        (_start, url) => {
            const started = performance.now();

            expect(() => parsePublicUrl({ url })).not.toThrow();
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
    );

    it("refuses long header and method text in time", async () => {
        const long = `${"\t ".repeat(hostileLength / 2)}\u0001a`;
        const started = performance.now();

        for (const input of [
            { headers: { a: long } },
            { headers: { [long]: "a" } },
            { method: long },
        ]) {
            await expect(
                fetchPublicUrl({ url: "http://127.0.0.1/", ...input }),
            ).rejects.toThrow(RangeError);
        }
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
