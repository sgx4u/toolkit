import { Agent, get } from "node:https";
import type { LookupAddress, LookupOptions } from "node:dns";
import type { LookupFunction } from "node:net";
import { describe, expect, it } from "vitest";
import { createPublicLookup } from "../node.js";

type Answer = {
    error: NodeJS.ErrnoException | null;
    address: string | LookupAddress[];
    family?: number | undefined;
};

/** A base `lookup` that answers with the addresses and records its options. */
function answering(
    addresses: string[] | Error,
    options: LookupOptions[] = [],
): LookupFunction {
    return (_hostname, asked, callback) => {
        options.push(asked);
        if (addresses instanceof Error) {
            callback(addresses, []);
            return;
        }
        callback(
            null,
            addresses.map((address) => ({ address, family: 4 })),
        );
    };
}

/** Resolves `a.test` through a checked lookup over `lookup`. */
function resolve(
    lookup: LookupFunction,
    options: LookupOptions = {},
): Promise<Answer> {
    return new Promise((done) => {
        createPublicLookup({ lookup })(
            "a.test",
            options,
            (error, address, family) => done({ error, address, family }),
        );
    });
}

describe("createPublicLookup", () => {
    it("asks for all addresses and passes family and hints", async () => {
        const options: LookupOptions[] = [];
        await resolve(answering(["8.8.8.8"], options), { family: 4, hints: 1 });

        expect(options).toEqual([{ family: 4, hints: 1, all: true }]);
    });

    it("answers in the form asked for", async () => {
        const lookup = answering(["8.8.8.8", "1.1.1.1"]);

        await expect(resolve(lookup)).resolves.toEqual({
            error: null,
            address: "8.8.8.8",
            family: 4,
        });
        await expect(resolve(lookup, { all: true })).resolves.toMatchObject({
            error: null,
            address: [{ address: "8.8.8.8" }, { address: "1.1.1.1" }],
        });
    });

    it("checks a base that answers with one address", async () => {
        const lookup: LookupFunction = (_host, _options, callback) =>
            callback(null, "10.0.0.1", 4);

        await expect(resolve(lookup)).resolves.toMatchObject({
            error: { code: "PUBLIC_URL" },
        });
    });

    it.each([
        [["10.0.0.1"]],
        [["8.8.8.8", "127.0.0.1"]],
        [["fe80::1%eth0"]],
        [["168.63.129.16"]],
    ])("refuses %j", async (addresses) => {
        const { error } = await resolve(answering(addresses), { all: true });

        expect(error).toMatchObject({
            name: "PublicUrlError",
            message: "The host resolves to an address that is not public",
            details: { reason: "private-address", hostname: "a.test" },
        });
    });

    it("turns an empty answer into ENOTFOUND", async () => {
        await expect(resolve(answering([]))).resolves.toMatchObject({
            error: { code: "ENOTFOUND", hostname: "a.test" },
        });
    });

    it("passes the error of the base on", async () => {
        const failure = new Error("no network");

        await expect(resolve(answering(failure))).resolves.toMatchObject({
            error: failure,
        });
    });

    it("refuses localhost through the system lookup and an agent", async () => {
        const agent = new Agent({ lookup: createPublicLookup() });
        const error = await new Promise((done) => {
            get("https://localhost/", { agent }).on("error", done);
        });
        agent.destroy();

        expect(error).toMatchObject({ details: { reason: "private-address" } });
    });
});
