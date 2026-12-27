import { describe, expect, it } from "vitest";
// eslint-disable-next-line no-restricted-imports -- Node checks the result as a second implementation
import { generateKeyPairSync } from "node:crypto";
import {
    createAwsEventStreamParser,
    createCloudFrontCookies,
    decodeDynamoDbItem,
    encodeDynamoDbItem,
    formatS3ObjectUrl,
    presignCloudFrontUrl,
    presignAwsUrl,
    presignS3Post,
    signAwsRequest,
} from "./index.js";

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
    "/",
    "//a",
    "?",
    "&",
    "&a=b",
    "=",
    "+",
    "%",
    "%2F",
    "#",
    " ",
    "\t",
    "a ",
    "\\",
    ".",
    "é",
    "😀",
];

const texts = pieces.map((piece) =>
    piece.repeat(Math.ceil(hostileLength / piece.length)),
);

const scope = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: `a${" ".repeat(hostileLength)}a`,
    region: "us-east-1",
    now: 0,
};

const cloudFront = {
    keyPairId: "K2JCJMDEHXQW5F",
    privateKey: generateKeyPairSync("ec", {
        namedCurve: "prime256v1",
    }).privateKey.export({ type: "pkcs8", format: "pem" }) as string,
    expiresAt: 2_000_000_000_000,
};

/** Runs a call that may only return or throw a `RangeError`, in time. */
async function expectInTime(call: () => unknown): Promise<void> {
    const started = performance.now();
    try {
        await call();
    } catch (error) {
        expect(error).toBeInstanceOf(RangeError);
    }

    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

describe("hostile input", () => {
    it.each(texts.map((text) => [text.slice(0, 12), text]))(
        "signs or refuses %j in time",
        async (_start, text) => {
            for (const url of [
                `https://a.example.com/${text}`,
                `https://a.example.com/?${text}`,
            ]) {
                for (const service of ["s3", "execute-api"]) {
                    await expectInTime(() =>
                        signAwsRequest({
                            ...scope,
                            service,
                            url,
                            headers: { a: `x${text}x` },
                        }),
                    );
                }

                await expectInTime(() => presignAwsUrl({ ...scope, url }));
            }

            await expectInTime(() =>
                formatS3ObjectUrl({
                    endpoint: `https://a.example.com/${text}`,
                    bucket: "bucket",
                    key: text,
                }),
            );
            await expectInTime(() =>
                presignS3Post({
                    ...scope,
                    url: `https://a.example.com/${text}`,
                    bucket: "bucket",
                    key: "a",
                    maxBytes: 1,
                    fields: { a: text },
                }),
            );
        },
        30_000,
    );

    it.each(texts.map((text) => [text.slice(0, 12), text]))(
        "signs CloudFront access to %j or refuses it in time",
        async (_start, text) => {
            const url = `https://a.example.com/${text}`;
            await expectInTime(() =>
                presignCloudFrontUrl({ ...cloudFront, url, resource: url }),
            );
            await expectInTime(() =>
                createCloudFrontCookies({ ...cloudFront, resource: url }),
            );
            await expectInTime(() =>
                presignCloudFrontUrl({
                    ...cloudFront,
                    url,
                    privateKey: `-----BEGIN PRIVATE KEY-----${text}`.repeat(2),
                }),
            );
        },
        30_000,
    );

    it("reads an event stream fed byte by byte in time", async () => {
        // An empty message, many times over, and then one byte at a time.
        const message = new Uint8Array([
            0, 0, 0, 16, 0, 0, 0, 0, 5, 194, 72, 235, 125, 152, 200, 255,
        ]);
        const stream = new Uint8Array(hostileLength * message.length);
        for (let index = 0; index < hostileLength; index += 1) {
            stream.set(message, index * message.length);
        }

        await expectInTime(() => createAwsEventStreamParser().feed(stream));
        await expectInTime(() => {
            const parser = createAwsEventStreamParser();
            for (let index = 0; index < hostileLength; index += 1) {
                parser.feed(stream.subarray(index, index + 1));
            }
        });
    });

    it("converts long DynamoDB values or refuses them in time", async () => {
        const zeros = "0".repeat(hostileLength);
        for (const text of [
            `${zeros}1`,
            `1${zeros}`,
            `1${zeros}1`,
            `0.${zeros}1`,
            `1${zeros}e-${hostileLength}`,
            `${"1".repeat(hostileLength)}x`,
            `1e${"9".repeat(hostileLength)}`,
        ]) {
            await expectInTime(() =>
                decodeDynamoDbItem({ item: { a: { N: text } } }),
            );
        }

        await expectInTime(() =>
            decodeDynamoDbItem({
                item: encodeDynamoDbItem({
                    list: Array.from({ length: hostileLength }, () => 1.5),
                    set: new Set(texts),
                    bytes: new Uint8Array(hostileLength),
                }),
            }),
        );
    });

    it("signs many headers, parameters and fields in time", async () => {
        const entries = Object.fromEntries(
            Array.from({ length: 10_000 }, (_, index) => [`a${index}`, "b"]),
        );
        const query = Object.keys(entries).join("&");

        await expectInTime(() =>
            signAwsRequest({
                ...scope,
                service: "s3",
                url: `https://a.example.com/?${query}`,
                headers: entries,
            }),
        );
        await expectInTime(() =>
            presignS3Post({
                ...scope,
                url: "https://a.example.com/",
                bucket: "bucket",
                key: "a",
                maxBytes: 1,
                fields: entries,
            }),
        );
    });
});
