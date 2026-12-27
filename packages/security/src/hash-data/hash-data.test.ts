import { describe, expect, it, vi } from "vitest";
import { hashData } from "./hash-data.js";

// The example messages of FIPS 180-4.
const long = "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq";

describe("hashData", () => {
    it.each([
        [
            "SHA-256",
            "abc",
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        ],
        [
            "SHA-256",
            "",
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        ],
        [
            "SHA-256",
            long,
            "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
        ],
        [
            "SHA-384",
            "abc",
            "cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
        ],
        [
            "SHA-512",
            "abc",
            "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
        ],
    ] as const)(
        "matches FIPS 180-4 for %s of %j",
        async (algorithm, data, digest) => {
            expect(await hashData({ data, algorithm })).toBe(digest);
        },
    );

    it("writes Base64 and URL-safe Base64", async () => {
        expect(await hashData({ data: "abc", encoding: "base64" })).toBe(
            "ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=",
        );
        expect(await hashData({ data: "abc", encoding: "base64url" })).toBe(
            "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0",
        );
    });

    it("reads bytes, a view into a buffer included", async () => {
        const bytes = new TextEncoder().encode("xabcx");
        const digest = await hashData({ data: "abc" });

        expect(await hashData({ data: bytes.subarray(1, 4) })).toBe(digest);
        expect(await hashData({ data: bytes.slice(1, 4).buffer })).toBe(digest);
    });

    it("says why it cannot run without crypto.subtle", async () => {
        vi.stubGlobal("crypto", {});

        await expect(hashData({ data: "abc" })).rejects.toThrow(
            /^hashData: crypto\.subtle is not available/,
        );
        vi.unstubAllGlobals();
    });
});
