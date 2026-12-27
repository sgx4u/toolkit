import { describe, expect, it } from "vitest";
import * as cryptoPackage from "./topics/crypto.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may return or reject, and the only
 * error allowed is its own `RangeError`, also for a value a request left out.
 * Every argument is frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const secret = "a".repeat(32);
const key = "A".repeat(43);
const oneTimeSecret = "A".repeat(32);

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createOneTimePasswordSecret: undefined,
    createRecoveryCodes: 2,
    createSignedToken: {
        payload: 1,
        secret,
        expiresIn: 60,
        now: 0,
        context: "c",
    },
    decryptBytes: { encrypted: new Uint8Array(40), key, context: "c" },
    decryptText: { encrypted: "v1.AAAA", key, context: "c" },
    encryptBytes: { bytes: new Uint8Array(3), key, context: "c" },
    encryptText: { text: "a", key, context: "c" },
    formatOneTimePasswordUri: {
        secret: oneTimeSecret,
        accountName: "a",
        issuer: "b",
        counter: 1,
        digits: 6,
        period: 30,
    },
    generateEncryptionKey: undefined,
    getHotpCode: { secret: oneTimeSecret, counter: 1, digits: 6 },
    getTotpCode: { secret: oneTimeSecret, now: 0, period: 30, digits: 6 },
    hashData: { data: "a" },
    hashPassword: { password: "a", iterations: 1000 },
    isEqualConstantTime: { value: "a", expected: "a" },
    signHmac: { data: "a", secret },
    signValue: { value: "a", secret, context: "c" },
    signWebhook: { body: "a", id: "a", secret, now: 0 },
    verifyHmac: { data: "a", secret, signature: "00" },
    verifyPassword: {
        password: "a",
        hash: "$pbkdf2-sha256$i=1000$c2FsdA$AAAAAAAAAAAAAAAAAAAAAA",
        iterations: 1000,
    },
    verifySignedToken: { token: "a.b", secret, now: 0, context: "c" },
    verifySignedValue: { signedValue: "a.b", secret, context: "c" },
    verifyTotpCode: {
        secret: oneTimeSecret,
        code: "000000",
        now: 0,
        period: 30,
        digits: 6,
        window: 1,
    },
    verifyWebhookSignature: {
        body: "a",
        headers: { "stripe-signature": "t=1,v1=00" },
        secret,
        format: "stripe",
        tolerance: 300,
        now: 0,
    },
};

/** The same four functions with a password in place of the key. */
const passwordArguments: [string, unknown][] = [
    [
        "decryptBytes",
        { encrypted: new Uint8Array(60), password: "a", context: "c" },
    ],
    ["decryptText", { encrypted: "v2.AAAA", password: "a", context: "c" }],
    [
        "encryptBytes",
        {
            bytes: new Uint8Array(3),
            password: "a",
            iterations: 1000,
            context: "c",
        },
    ],
    [
        "encryptText",
        { text: "a", password: "a", iterations: 1000, context: "c" },
    ],
];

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
/** What a request, a database or the environment may hold in place of text. */
const missingValues = [undefined, null, 5, {}, ["a"]];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
/** Fields whose types allow a fixed set of texts only. */
const fixedFields = new Set(["format"]);

const functionNames = Object.entries(cryptoPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each([
        ...functionNames.map((name): [string, unknown] => [
            name,
            ordinaryArguments[name],
        ]),
        ...passwordArguments,
    ])(
        "%s returns or throws its own RangeError",
        async (name, ordinary) => {
            const call = (
                cryptoPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinary)) {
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

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            if (fixedFields.has(field)) continue;
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    for (const variant of variants) freeze(variant);

    return variants;
}

/** Awkward forms of one value, chosen from its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return [...awkwardTexts, ...missingValues];
    if (typeof value === "number") return awkwardNumbers;
    if (value instanceof Uint8Array) {
        return [
            new Uint8Array(),
            new Uint8Array(1),
            new Uint8Array(10_000),
            ...missingValues,
        ];
    }

    return [];
}

/** Freezes an object and its nested objects. A byte array cannot be frozen. */
function freeze(value: unknown): void {
    if (value === null || typeof value !== "object") return;
    if (ArrayBuffer.isView(value)) return;
    Object.values(value).forEach(freeze);
    Object.freeze(value);
}
