import { describe, expect, it } from "vitest";
import { signHmac } from "./sign-hmac.js";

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

describe("signHmac", () => {
    it.each(cases)(
        "matches RFC 4231 for $signature",
        async ({ secret, data, signature }) => {
            expect(await signHmac({ data, secret })).toBe(signature);
        },
    );

    it.each([
        [
            "SHA-384" as const,
            "afd03944d84895626b0825f4ab46907f15f9dadbe4101ec682aa034c7cebc59cfaea9ea9076ede7f4af152e8b2fa9cb6",
        ],
        [
            "SHA-512" as const,
            "87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854",
        ],
    ])("matches RFC 4231 for %s", async (algorithm, signature) => {
        const secret = new Uint8Array(20).fill(0x0b);

        expect(await signHmac({ data: "Hi There", secret, algorithm })).toBe(
            signature,
        );
    });

    it("rejects an empty secret", async () => {
        await expect(signHmac({ data: "a", secret: "" })).rejects.toThrow(
            new RangeError(
                "signHmac: secret must be at least 1 bytes, received 0",
            ),
        );
    });
});
