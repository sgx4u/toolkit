import { describe, expect, it } from "vitest";
import { signHmac } from "../sign-hmac/sign-hmac.js";
import { verifyHmac } from "./verify-hmac.js";

const cases = [
    {
        secret: new Uint8Array(20).fill(0x0b),
        data: "Hi There",
        signature:
            "b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7",
    },
    {
        secret: "Jefe",
        data: "what do ya want for nothing?",
        signature:
            "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    },
    {
        secret: new Uint8Array(20).fill(0xaa),
        data: new Uint8Array(50).fill(0xdd),
        signature:
            "773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe",
    },
    {
        secret: new Uint8Array(131).fill(0xaa),
        data: "Test Using Larger Than Block-Size Key - Hash Key First",
        signature:
            "60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54",
    },
];

describe("verifyHmac", () => {
    it.each(cases)(
        "accepts the RFC 4231 signature $signature",
        async (given) => {
            expect(await verifyHmac(given)).toBe(true);
            expect(
                await verifyHmac({
                    ...given,
                    signature: given.signature.toUpperCase(),
                }),
            ).toBe(true);
        },
    );

    it.each(["base64", "base64url"] as const)("reads %s", async (encoding) => {
        const signature = await signHmac({ data: "a", secret: "b", encoding });

        expect(
            await verifyHmac({ data: "a", secret: "b", signature, encoding }),
        ).toBe(true);
    });

    it.each(["", "zz", "5bdcc146", "0".repeat(64)])(
        "refuses %j",
        async (signature) => {
            expect(
                await verifyHmac({ data: "a", secret: "b", signature }),
            ).toBe(false);
        },
    );

    it("refuses changed data", async () => {
        const signature = await signHmac({ data: "a", secret: "b" });

        expect(await verifyHmac({ data: "c", secret: "b", signature })).toBe(
            false,
        );
    });

    it("rejects an empty secret", async () => {
        await expect(
            verifyHmac({ data: "a", secret: "", signature: "00" }),
        ).rejects.toThrow(RangeError);
    });
});
