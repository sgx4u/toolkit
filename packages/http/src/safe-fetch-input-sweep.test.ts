import { describe, expect, it } from "vitest";
import * as nodeEntry from "./node.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * awkward texts, on frozen input. No call reaches the network. `fetchPublicUrl`
 * rejects each with a `PublicUrlError`, the other calls only return.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createPublicLookup: {},
    fetchPublicUrl: { url: "http://127.0.0.1/" },
    parsePublicUrl: { url: "https://example.com/" },
    PublicUrlError: "refused",
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "http://",
    "http://[",
    "http://%",
    "http://\uD800/",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "file:///etc/passwd",
];

/** Frozen arguments for one URL. */
const frozen = (url: string): object =>
    Object.freeze({ url, allowedPorts: Object.freeze([80, 443]) });

describe("input sweep", () => {
    it("has one ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(
            Object.keys(nodeEntry).sort(),
        );
    });

    it.each(["", ...awkwardTexts])(
        "parsePublicUrl only returns for %j",
        (url) => {
            expect(nodeEntry.parsePublicUrl(frozen(url) as never).success).toBe(
                false,
            );
        },
    );

    it.each(awkwardTexts)("fetchPublicUrl refuses %j", async (url) => {
        await expect(
            nodeEntry.fetchPublicUrl(frozen(url) as never),
        ).rejects.toMatchObject({ name: "PublicUrlError" });
    });

    it("takes its ordinary arguments", async () => {
        const { createPublicLookup, fetchPublicUrl, PublicUrlError } =
            nodeEntry;

        expect(createPublicLookup()).toBeTypeOf("function");
        expect(createPublicLookup(Object.freeze({}))).toBeTypeOf("function");
        await expect(
            fetchPublicUrl(frozen("http://127.0.0.1/") as never),
        ).rejects.toMatchObject({ details: { reason: "private-address" } });
        expect(
            new PublicUrlError("refused", { details: { reason: "port" } }),
        ).toBeInstanceOf(Error);
    });
});
