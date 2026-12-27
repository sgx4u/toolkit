// eslint-disable-next-line no-restricted-imports -- Node checks the result as a second implementation
import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createCloudFrontCookies } from "../index.js";

const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const signing = {
    keyPairId: "K2JCJMDEHXQW5F",
    privateKey: rsa.privateKey.export({
        type: "pkcs8",
        format: "pem",
    }) as string,
    expiresAt: 1_426_500_000_000,
};
const file = "https://d111111abcdef8.cloudfront.net/horizon.jpg";

/** Undoes the Base64 alphabet of CloudFront. */
function decode(value: string): Buffer {
    return Buffer.from(
        value.replace(/-/g, "+").replace(/_/g, "=").replace(/~/g, "/"),
        "base64",
    );
}

/** Tells whether the signature cookie signs the policy. */
function isSigned(cookies: Record<string, string>, policy: string): boolean {
    return verify(
        "sha256",
        Buffer.from(policy),
        rsa.publicKey,
        decode(cookies["CloudFront-Signature"]!),
    );
}

describe("createCloudFrontCookies", () => {
    it("uses the canned policy for one file", async () => {
        const cookies = await createCloudFrontCookies({
            ...signing,
            resource: file,
        });

        expect(Object.keys(cookies)).toEqual([
            "CloudFront-Expires",
            "CloudFront-Signature",
            "CloudFront-Key-Pair-Id",
            "CloudFront-Hash-Algorithm",
        ]);
        expect(cookies["CloudFront-Expires"]).toBe("1426500000");
        expect(cookies["CloudFront-Hash-Algorithm"]).toBe("SHA256");
        expect(
            isSigned(
                cookies,
                `{"Statement":[{"Resource":"${file}","Condition":{"DateLessThan":{"AWS:EpochTime":1426500000}}}]}`,
            ),
        ).toBe(true);
    });

    it.each([
        { resource: "https://d111111abcdef8.cloudfront.net/videos/*" },
        { resource: `${file}?size=large` },
        { resource: file, ipRange: "192.0.2.0/24" },
        { resource: file, startsAt: 1_426_000_000_000 },
    ])("uses a custom policy for %o", async (change) => {
        const cookies = await createCloudFrontCookies({
            ...signing,
            ...change,
        });
        const policy = decode(cookies["CloudFront-Policy"]!).toString();

        expect(cookies["CloudFront-Expires"]).toBeUndefined();
        expect(JSON.parse(policy).Statement[0].Resource).toBe(change.resource);
        expect(isSigned(cookies, policy)).toBe(true);
    });

    it.each([
        ["resource", { resource: "*" }],
        ["resource", { resource: "*://a.example.com/*" }],
        ["resource", { resource: "https://a.example.com/é" }],
        ["resource", { resource: `${file}#t=10` }],
        ["expiresAt", { expiresAt: 1_426_500_000 }],
        ["privateKey", { privateKey: "" }],
    ])("refuses a wrong %s", async (name, change) => {
        await expect(
            createCloudFrontCookies({ ...signing, resource: file, ...change }),
        ).rejects.toThrow(
            new RegExp(`^createCloudFrontCookies: ${name} must be `),
        );
    });
});
