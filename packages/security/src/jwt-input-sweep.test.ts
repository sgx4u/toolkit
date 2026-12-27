import { describe, expect, it } from "vitest";
import * as jwtPackage from "./topics/jwt.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow, or a request or the environment may
 * hold in their place. A call may return or reject, and the only error allowed
 * is its own `RangeError`. Every argument is frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const secret = "a".repeat(32);

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    createJwksKeyResolver: {
        url: "https://example.com/jwks",
        maximumAge: 1,
        cooldown: 1,
        timeout: 1,
    },
    decodeJwt: "e30.e30.c2ln",
    signJwt: {
        payload: { sub: "a" },
        key: secret,
        algorithm: "HS256",
        expiresIn: 60,
        keyId: "a",
        type: "JWT",
        now: 0,
    },
    verifyJwt: {
        // The header is {"alg":"HS256"} and the claims are {"exp":1}.
        token: "eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjF9.AAAA",
        key: secret,
        algorithms: ["HS256"],
        issuer: "a",
        audience: "a",
        clockTolerance: 0,
        now: 0,
    },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "-----BEGIN PRIVATE KEY-----",
];
const missingValues = [undefined, null, 5, {}, ["a"]];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.keys(jwtPackage).sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        async (name) => {
            const call = (
                jwtPackage as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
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
    );
});

/** Lists the ordinary argument and its awkward forms, all frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants = [ordinary, ...listAwkwardValues(ordinary)];
    if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
    }

    return variants.map((variant) => Object.freeze(variant));
}

/** Awkward forms of one value, chosen from its kind. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return [...awkwardTexts, ...missingValues];

    return typeof value === "number" ? awkwardNumbers : [];
}
