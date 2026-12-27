// eslint-disable-next-line no-restricted-imports -- Node checks the result as a second implementation
import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { presignCloudFrontUrl } from "../index.js";

const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const ec = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pkcs8 = rsa.privateKey.export({ type: "pkcs8", format: "pem" }) as string;
const keys = {
    "RSA PKCS#8": [pkcs8, rsa.publicKey],
    "RSA PKCS#1": [
        rsa.privateKey.export({ type: "pkcs1", format: "pem" }) as string,
        rsa.publicKey,
    ],
    "ECDSA PKCS#8": [
        ec.privateKey.export({ type: "pkcs8", format: "pem" }) as string,
        ec.publicKey,
    ],
    "ECDSA SEC1": [
        `-----BEGIN EC PARAMETERS-----\nBggqhkjOPQMBBw==\n-----END EC PARAMETERS-----\n${ec.privateKey.export({ type: "sec1", format: "pem" }) as string}`,
        ec.publicKey,
    ],
} as const;

const signing = {
    keyPairId: "K2JCJMDEHXQW5F",
    privateKey: pkcs8,
    expiresAt: 1_767_290_400_000,
};
const base = "https://d111111abcdef8.cloudfront.net/horizon.jpg";
/** The canned policy example of the CloudFront guide, without whitespace. */
const documentedPolicy = `{"Statement":[{"Resource":"${base}?size=large&license=yes","Condition":{"DateLessThan":{"AWS:EpochTime":1767290400}}}]}`;

/** Undoes the Base64 alphabet of CloudFront. */
function decode(value: string): Buffer {
    return Buffer.from(
        value.replace(/-/g, "+").replace(/_/g, "=").replace(/~/g, "/"),
        "base64",
    );
}

/** Reads one parameter as it is written. */
function read(url: string, name: string): string {
    return new RegExp(`[?&]${name}=([^&]*)`).exec(url)![1]!;
}

describe("presignCloudFrontUrl", () => {
    it.each(Object.entries(keys))(
        "signs the documented canned policy with an %s key",
        async (_name, [privateKey, publicKey]) => {
            const url = await presignCloudFrontUrl({
                ...signing,
                privateKey,
                url: `${base}?size=large&license=yes#part`,
            });

            expect(url).toMatch(
                /\?size=large&license=yes&Expires=1767290400&Signature=[\w~-]+&Key-Pair-Id=K2JCJMDEHXQW5F&Hash-Algorithm=SHA256$/,
            );
            expect(
                verify(
                    "sha256",
                    Buffer.from(documentedPolicy),
                    publicKey,
                    decode(read(url, "Signature")),
                ),
            ).toBe(true);
        },
    );

    it.each(["pkcs8", "pkcs1"] as const)(
        "refuses an encrypted %s key",
        async (type) => {
            const privateKey = rsa.privateKey.export({
                type,
                format: "pem",
                cipher: "aes-256-cbc",
                passphrase: "secret",
            }) as string;

            await expect(
                presignCloudFrontUrl({ ...signing, url: base, privateKey }),
            ).rejects.toThrow("presignCloudFrontUrl: privateKey must be ");
        },
    );

    it("writes valid DER for every ECDSA signature", async () => {
        for (let index = 0; index < 200; index += 1) {
            const url = await presignCloudFrontUrl({
                ...signing,
                privateKey: keys["ECDSA PKCS#8"][0],
                url: `${base}?size=large&license=yes`,
            });
            expect(
                verify(
                    "sha256",
                    Buffer.from(documentedPolicy),
                    ec.publicKey,
                    decode(read(url, "Signature")),
                ),
            ).toBe(true);
        }
    });

    it("carries a custom policy for a start, a range or a pattern", async () => {
        const url = await presignCloudFrontUrl({
            ...signing,
            url: base,
            startsAt: new Date(1_767_000_000_999),
            ipRange: "192.0.2.0/24",
            resource: "https://d111111abcdef8.cloudfront.net/*",
        });
        const policy = decode(read(url, "Policy")).toString();

        expect(url).toContain(`${base}?Policy=`);
        expect(url).not.toContain("Expires=");
        expect(policy).toBe(
            '{"Statement":[{"Resource":"https://d111111abcdef8.cloudfront.net/*","Condition":{"DateLessThan":{"AWS:EpochTime":1767290400},"DateGreaterThan":{"AWS:EpochTime":1767000000},"IpAddress":{"AWS:SourceIp":"192.0.2.0/24"}}}]}',
        );
        expect(
            verify(
                "sha256",
                Buffer.from(policy),
                rsa.publicKey,
                decode(read(url, "Signature")),
            ),
        ).toBe(true);
    });

    it("signs the URL it returns, without wildcards", async () => {
        const url = await presignCloudFrontUrl({
            ...signing,
            url: "HTTPS://CDN.example.com:443/a b/é*.png?q=a?b*",
            ipRange: "10.0.0.1/32",
        });
        const signed = "https://cdn.example.com/a%20b/%C3%A9%2A.png?q=a%3Fb%2A";

        expect(url.startsWith(`${signed}&Policy=`)).toBe(true);
        expect(decode(read(url, "Policy")).toString()).toContain(
            `"Resource":"${signed}"`,
        );
    });

    it.each([
        ["url", { url: "ftp://a.example.com/a" }],
        ["url", { url: "/a" }],
        ["url", { url: `${base}?Expires=1` }],
        ["url", { url: `${base}?Hash-Algorithm=SHA1` }],
        ["keyPairId", { keyPairId: "a&b" }],
        ["keyPairId", { keyPairId: undefined as unknown as string }],
        ["privateKey", { privateKey: undefined as unknown as string }],
        ["expiresAt", { expiresAt: 1_767_290_400 }],
        ["expiresAt", { expiresAt: new Date("no") }],
        ["startsAt", { startsAt: signing.expiresAt }],
        ["ipRange", { ipRange: "192.0.2.10" }],
        ["ipRange", { ipRange: "256.0.0.1/32" }],
        ["ipRange", { ipRange: "2001:db8::/32" }],
        ["resource", { resource: "d111.cloudfront.net/a" }],
        ["resource", { resource: "https://a.example.com/a b" }],
        ["resource", { resource: "https://a.example.com/a#b" }],
        ["privateKey", { privateKey: "secret-key-text" }],
        ["privateKey", { privateKey: pkcs8.replace(/\n/g, "\\n") }],
        [
            "privateKey",
            {
                privateKey: generateKeyPairSync("ec", {
                    namedCurve: "secp384r1",
                }).privateKey.export({ type: "sec1", format: "pem" }) as string,
            },
        ],
    ])("refuses a wrong %s", async (name, change) => {
        const call = presignCloudFrontUrl({
            ...signing,
            url: base,
            ...change,
        });

        await expect(call).rejects.toThrow(RangeError);
        await expect(call).rejects.toThrow(
            new RegExp(`^presignCloudFrontUrl: ${name} must be `),
        );
        await expect(call).rejects.not.toThrow(/secret-key-text|MII/);
    });
});

describe("the limits of a CloudFront time", () => {
    const first = 100_000_000_000;
    const last = 253_402_300_799_999;

    it.each([
        [first, 100_000_000],
        [last, 253_402_300_799],
    ])("writes %d as %d seconds", async (expiresAt, seconds) => {
        const url = await presignCloudFrontUrl({
            ...signing,
            url: base,
            expiresAt,
        });

        expect(read(url, "Expires")).toBe(String(seconds));
    });

    it.each([first - 1, last + 1])("refuses %d", async (moment) => {
        for (const times of [{ expiresAt: moment }, { startsAt: moment }]) {
            await expect(
                presignCloudFrontUrl({ ...signing, url: base, ...times }),
            ).rejects.toThrow(/must be a Date or milliseconds since 1970/);
        }
    });
});
