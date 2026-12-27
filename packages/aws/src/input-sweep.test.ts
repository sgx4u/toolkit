// eslint-disable-next-line no-restricted-imports -- Node checks the result as a second implementation
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import * as awsPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow, and with what comes from outside
 * the program: an environment variable that is not set, and a DynamoDB answer
 * of any shape. A call may return or reject, and the only error allowed is its
 * own `RangeError`. Every argument is frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one. A field that excludes another one of that entry goes in
 * `alternativeArguments`.
 */

const signing = {
    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
    secretAccessKey: "secret",
    sessionToken: "token",
    region: "us-east-1",
    now: 0,
};

const cloudFront = {
    keyPairId: "K2JCJMDEHXQW5F",
    privateKey: generateKeyPairSync("ec", {
        namedCurve: "prime256v1",
    }).privateKey.export({ type: "pkcs8", format: "pem" }),
    expiresAt: 2_000_000_000_000,
    startsAt: 1_000_000_000_000,
    ipRange: "192.0.2.0/24",
};

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, object> = {
    createAwsEventStreamParser: { maximumMessageSize: 100 },
    createCloudFrontCookies: {
        ...cloudFront,
        resource: "https://a.example.com/*",
    },
    presignCloudFrontUrl: {
        ...cloudFront,
        url: "https://a.example.com/a?b=1",
        resource: "https://a.example.com/*",
    },
    decodeDynamoDbItem: { item: { a: { S: "a" } }, numbers: "text" },
    encodeDynamoDbItem: { a: "a", b: 1, c: ["a"], d: { e: true } },
    formatS3ObjectUrl: {
        endpoint: "https://s3.amazonaws.com",
        bucket: "bucket",
        key: "a",
        addressing: "path",
    },
    presignAwsUrl: {
        ...signing,
        url: "https://a.example.com/a?b=1",
        service: "s3",
        method: "GET",
        expiresIn: 60,
        headers: { a: "1" },
    },
    presignS3Post: {
        ...signing,
        url: "https://a.example.com/",
        bucket: "bucket",
        key: "a",
        maxBytes: 10,
        minBytes: 0,
        expiresIn: 60,
        fields: { acl: "private" },
        fieldPrefixes: { "content-type": "" },
    },
    signAwsRequest: {
        ...signing,
        url: "https://a.example.com/a?b=1",
        service: "s3",
        method: "GET",
        headers: { a: "1" },
        body: "a",
    },
};

/** The fields that cannot stand in the same argument as the ones above. */
const alternativeArguments: Record<string, object> = {
    presignS3Post: {
        ...signing,
        url: "https://a.example.com/",
        bucket: "bucket",
        keyPrefix: "a/",
        maxBytes: 10,
    },
    signAwsRequest: {
        ...signing,
        url: "https://a.example.com/a",
        service: "s3",
        method: "PUT",
        bodyHash: "UNSIGNED-PAYLOAD",
    },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
/** Fields that are usually read from the environment, and may be missing. */
const environmentFields = new Set([
    "accessKeyId",
    "secretAccessKey",
    "sessionToken",
    "region",
    "bucket",
    "keyPairId",
    "privateKey",
]);
/** What an answer or a socket may hold in place of an item or bytes. */
const otherValues = [undefined, null, 5, {}, ["a"], new Map([["a", "1"]])];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
/** Fields that hold an object of texts. */
const recordFields = new Set(["headers", "fields", "fieldPrefixes"]);

const functionNames = Object.keys(awsPackage).sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        async (name) => {
            const call = (
                awsPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            const alternative = alternativeArguments[name];
            for (const argument of [
                ...listArguments(ordinaryArguments[name]!),
                ...(alternative ? listArguments(alternative) : []),
            ]) {
                let thrown: unknown;
                try {
                    await call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown).toBeInstanceOf(RangeError);
                expect((thrown as RangeError).message).toMatch(
                    new RegExp(`^${name}: `),
                );
            }
        },
        20_000,
    );
});

describe("input sweep of feed", () => {
    it.each([...awkwardTexts, ...otherValues, new Blob(), new ArrayBuffer(3)])(
        "returns or throws its own RangeError for %j",
        (chunk) => {
            const parser = awsPackage.createAwsEventStreamParser();
            let thrown: unknown;
            try {
                parser.feed(chunk as Uint8Array);
            } catch (error) {
                thrown = error;
            }

            if (thrown === undefined) return;
            expect(thrown).toBeInstanceOf(RangeError);
            expect((thrown as RangeError).message).toMatch(
                /^createAwsEventStreamParser: /,
            );
        },
    );
});

/** The exports that sign, which is all that needs Web Crypto. */
const signerNames = functionNames.filter(
    (name) =>
        ![
            "createAwsEventStreamParser",
            "decodeDynamoDbItem",
            "encodeDynamoDbItem",
            "formatS3ObjectUrl",
        ].includes(name),
);

describe("without crypto.subtle", () => {
    it.each(signerNames)(
        "%s rejects with an Error that says so",
        async (name) => {
            const call = (
                awsPackage as unknown as Record<
                    string,
                    (argument: unknown) => Promise<unknown>
                >
            )[name]!;
            vi.stubGlobal("crypto", {});
            try {
                const result = call(ordinaryArguments[name]);

                await expect(result).rejects.toThrow("crypto.subtle");
                await expect(result).rejects.not.toBeInstanceOf(RangeError);
            } finally {
                vi.unstubAllGlobals();
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: object): unknown[] {
    const variants: object[] = [ordinary];
    for (const [field, value] of Object.entries(ordinary)) {
        for (const other of listAwkwardValues(field, value)) {
            variants.push({ ...ordinary, [field]: other });
        }
    }

    for (const variant of variants) {
        Object.values(variant).forEach(Object.freeze);
        Object.freeze(variant);
    }

    return variants;
}

/** Lists the awkward values of a field that ordinarily holds `value`. */
function listAwkwardValues(field: string, value: unknown): unknown[] {
    const records = [{}, ...awkwardTexts.map((text) => ({ [text]: text }))];
    if (field === "addressing" || field === "numbers") return [];
    if (field === "item") {
        return [
            ...records,
            ...otherValues,
            ...otherValues.map((other) => ({ a: other })),
        ];
    }

    if (recordFields.has(field)) return records;
    if (typeof value === "number") return awkwardNumbers;

    return environmentFields.has(field)
        ? [...awkwardTexts, undefined]
        : awkwardTexts;
}
