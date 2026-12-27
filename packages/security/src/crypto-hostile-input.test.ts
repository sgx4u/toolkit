import { describe, expect, it } from "vitest";
import * as cryptoPackage from "./topics/crypto.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    ".".repeat(hostileLength),
    "=".repeat(hostileLength),
    " ".repeat(hostileLength),
    "a.".repeat(hostileLength / 2),
    "v1,a ".repeat(hostileLength / 5),
    "t=1,v1=a,".repeat(hostileLength / 10),
    "$".repeat(hostileLength),
    `$pbkdf2-sha256$i=1$${"A".repeat(hostileLength)}`,
    `v1.${"A".repeat(hostileLength)}`,
    `v2.${"A".repeat(hostileLength)}`,
    `a${"\u0301".repeat(hostileLength / 2)}${"\u0316".repeat(hostileLength / 2)}`,
    `e30.${"W1tb".repeat(hostileLength / 4)}.`,
];

const secret = "a".repeat(32);
const key = "A".repeat(43);

/** Every place where a function reads text that may come from outside. */
const readers: [string, (text: string) => unknown][] = [
    [
        "decryptText",
        (text) => cryptoPackage.decryptText({ encrypted: text, key }),
    ],
    [
        "decryptText with a password",
        (text) => cryptoPackage.decryptText({ encrypted: text, password: "a" }),
    ],
    [
        "decryptText password",
        (text) =>
            cryptoPackage.decryptText({ encrypted: "v2.AAAA", password: text }),
    ],
    [
        "verifyHmac",
        (text) =>
            cryptoPackage.verifyHmac({ data: text, secret, signature: text }),
    ],
    [
        "verifySignedValue",
        (text) =>
            cryptoPackage.verifySignedValue({ signedValue: text, secret }),
    ],
    [
        "verifySignedToken",
        (text) => cryptoPackage.verifySignedToken({ token: text, secret }),
    ],
    [
        "verifyTotpCode",
        (text) =>
            cryptoPackage.verifyTotpCode({
                secret: "A".repeat(16),
                code: text,
            }),
    ],
    [
        "verifyPassword",
        (text) => cryptoPackage.verifyPassword({ password: "a", hash: text }),
    ],
    [
        "verifyPassword password",
        (text) =>
            cryptoPackage.verifyPassword({
                password: text,
                hash: "$pbkdf2-sha256$i=1000$c2FsdA$AAAAAAAAAAAAAAAAAAAAAA",
            }),
    ],
    ...(["standard", "stripe", "github", "slack"] as const).map(
        (format): [string, (text: string) => unknown] => [
            `verifyWebhookSignature ${format}`,
            (text) =>
                cryptoPackage.verifyWebhookSignature({
                    body: text,
                    headers: {
                        "webhook-id": "a",
                        "webhook-timestamp": "1",
                        "webhook-signature": text,
                        "stripe-signature": text,
                        "x-hub-signature-256": text,
                        "x-slack-signature": text,
                        "x-slack-request-timestamp": "1",
                    },
                    secret: "c2VjcmV0",
                    format,
                }),
        ],
    ),
];

describe("hostile input", () => {
    it.each(readers)(
        "%s finishes a 100,000 character hostile input",
        async (_name, read) => {
            for (const text of hostileTexts) {
                const started = performance.now();
                await read(text);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
        30_000,
    );
});
