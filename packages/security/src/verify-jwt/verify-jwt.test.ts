// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import { createHmac, generateKeyPairSync } from "node:crypto";
import { describe, expect, expectTypeOf, it } from "vitest";
import { signJwt } from "../sign-jwt/sign-jwt.js";
import type {
    JwkType,
    JwtAlgorithmType,
    JwtKeyType,
} from "../types/jwt.type.js";
import { verifyJwt } from "./verify-jwt.js";
import type { VerifyJwtArgumentsType } from "./verify-jwt.type.js";

const secret = "s".repeat(32);
const now = 1_000_000;
const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const p256 = generateKeyPairSync("ec", { namedCurve: "P-256" });
const publicPem = rsa.publicKey.export({
    type: "spki",
    format: "pem",
}) as string;
const encode = (value: unknown): string =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

/** Writes a token with any header and claims, signed with the secret. */
function forge(
    payload: unknown,
    header: object = { alg: "HS256" },
    key = secret,
): string {
    const text = `${encode(header)}.${encode(payload)}`;

    return `${text}.${createHmac("sha256", key).update(text).digest("base64url")}`;
}

const check = (token: string, settings: Partial<VerifyJwtArgumentsType> = {}) =>
    verifyJwt({ token, key: secret, algorithms: ["HS256"], now, ...settings });
const reasonOf = async (
    token: string,
    settings: Partial<VerifyJwtArgumentsType> = {},
) => {
    const result = await check(token, settings);

    return result.isValid ? "valid" : result.reason;
};

describe("verifyJwt", () => {
    it("reads the token of RFC 7515, appendix A.1", async () => {
        const token =
            "eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
        const key = {
            kty: "oct",
            k: "AyM1SysPpbyDfgZld3umj1qzKObwVMkoqQ-EstJQLr_T-1qS0gZH75aKtMN3Yj0iPS4hcgUuTwjAzZr1Z9CAow",
        };
        const settings = { token, key, algorithms: ["HS256"] as const };

        expect(
            await verifyJwt({ ...settings, now: 1_300_819_379_999 }),
        ).toEqual({
            isValid: true,
            header: { typ: "JWT", alg: "HS256" },
            payload: {
                iss: "joe",
                exp: 1_300_819_380,
                "http://example.com/is_root": true,
            },
        });
        expect(
            await verifyJwt({ ...settings, now: 1_300_819_380_000 }),
        ).toEqual({ isValid: false, reason: "expired" });
    });

    it.each<[JwtAlgorithmType, { privateKey: unknown; publicKey: unknown }]>([
        ["RS256", rsa],
        ["PS512", rsa],
        ["ES256", p256],
        ["ES384", generateKeyPairSync("ec", { namedCurve: "P-384" })],
        ["ES512", generateKeyPairSync("ec", { namedCurve: "P-521" })],
        ["EdDSA", generateKeyPairSync("ed25519")],
    ])("checks what signJwt signed with %s", async (algorithm, pair) => {
        const { privateKey, publicKey } = pair as typeof rsa;
        const token = await signJwt({
            payload: { sub: "42" },
            key: privateKey.export({ format: "jwk" }) as JwkType,
            algorithm,
            expiresIn: 60,
        });
        const settings = {
            key: publicKey.export({ type: "spki", format: "pem" }) as string,
            algorithms: [algorithm],
        };

        expect(await verifyJwt({ token, ...settings })).toMatchObject({
            isValid: true,
            payload: { sub: "42" },
        });
        const [header, , signature] = token.split(".");
        const changed = `${header}.${encode({ sub: "1", exp: 9e9 })}.${signature}`;
        expect(await verifyJwt({ token: changed, ...settings })).toEqual({
            isValid: false,
            reason: "badSignature",
        });
    });

    it.each([
        "",
        "a.b",
        "Bearer a.b.c",
        `${encode([])}.${encode({})}.AA`,
        forge({ exp: "2000" }),
        forge({ exp: 2000, aud: [1] }),
        forge({ exp: 2000, iss: 5 }),
        forge({ exp: 2000 }, { alg: "HS256", crit: ["b64"], b64: false }),
        forge({ exp: 2000 }, { alg: ["HS256"] }),
        forge({ exp: 2000 }, { alg: "HS256", kid: 1 }),
        undefined as unknown as string,
    ])("finds %j malformed", async (token) => {
        expect(await reasonOf(token)).toBe("malformed");
    });

    it("never takes the algorithm from the token", async () => {
        const claims = { exp: 2000 };
        const text = `${encode({ alg: "none" })}.${encode(claims)}`;

        expect(await reasonOf(`${text}.`)).toBe("wrongAlgorithm");
        // A token signed with the text of the public key as the secret.
        expect(
            await reasonOf(forge(claims, { alg: "HS256" }, publicPem), {
                key: publicPem,
                algorithms: ["RS256"],
            }),
        ).toBe("wrongAlgorithm");
        await expect(
            check(forge(claims, { alg: "HS256" }, publicPem), {
                key: publicPem,
            }),
        ).rejects.toThrow("key must be a shared secret");
    });

    it("finds a token of another secret or without a signature", async () => {
        expect(await reasonOf(forge({ exp: 2000 }, undefined, "x"))).toBe(
            "badSignature",
        );
        const [header, payload] = forge({ exp: 2000 }).split(".");
        expect(await reasonOf(`${header}.${payload}.`)).toBe("badSignature");
        expect(await reasonOf(`${header}.${payload}.A`)).toBe("badSignature");
    });

    it("checks the times", async () => {
        expect(await reasonOf(forge({}))).toBe("missingExpiry");
        expect(await reasonOf(forge({}), { allowMissingExpiry: true })).toBe(
            "valid",
        );
        expect(await reasonOf(forge({ exp: 1001 }))).toBe("valid");
        expect(await reasonOf(forge({ exp: 1000 }))).toBe("expired");
        expect(
            await reasonOf(forge({ exp: 1000 }), { clockTolerance: 1 }),
        ).toBe("valid");
        expect(await reasonOf(forge({ exp: 2000, nbf: 1000 }))).toBe("valid");
        expect(await reasonOf(forge({ exp: 2000, nbf: 1001 }))).toBe(
            "notYetValid",
        );
        expect(
            await reasonOf(forge({ exp: 2000, nbf: 1001 }), {
                clockTolerance: 1,
            }),
        ).toBe("valid");
    });

    it("checks the issuer and the audience", async () => {
        const token = forge({ exp: 2000, iss: "a", aud: ["x", "y"] });
        const audience = "x";

        expect(await reasonOf(token, { issuer: "a", audience })).toBe("valid");
        expect(
            await reasonOf(token, { issuer: ["b", "a"], audience: ["z", "y"] }),
        ).toBe("valid");
        expect(await reasonOf(token, { issuer: "b", audience })).toBe(
            "wrongIssuer",
        );
        expect(await reasonOf(token, { audience: "z" })).toBe("wrongAudience");
        // Made for another service, as far as this one can tell.
        expect(await reasonOf(token)).toBe("wrongAudience");
        const bare = forge({ exp: 2000 });
        expect(await reasonOf(bare, { issuer: "a" })).toBe("wrongIssuer");
        expect(await reasonOf(bare, { audience })).toBe("wrongAudience");
    });

    it("checks the type", async () => {
        const token = forge({ exp: 2000 }, { alg: "HS256", typ: "AT+jwt" });

        expect(await reasonOf(token, { type: "application/at+jwt" })).toBe(
            "valid",
        );
        expect(await reasonOf(token, { type: "JWT" })).toBe("wrongType");
        expect(await reasonOf(forge({ exp: 2000 }), { type: "JWT" })).toBe(
            "wrongType",
        );
    });

    it("finds the key in a set and through a function", async () => {
        const jwk = (
            pair: Pick<typeof rsa | typeof p256, "publicKey">,
            kid: string,
        ): JwkType => ({
            ...(pair.publicKey.export({ format: "jwk" }) as JwkType),
            kid,
        });
        const token = await signJwt({
            payload: {},
            key: p256.privateKey.export({ format: "jwk" }) as JwkType,
            algorithm: "ES256",
            keyId: "b",
            expiresIn: 60,
            now,
        });
        const algorithms = ["RS256", "ES256"] as const;
        const keys = [jwk(rsa, "a"), jwk(p256, "b")];

        expect(await reasonOf(token, { key: { keys }, algorithms })).toBe(
            "valid",
        );
        expect(
            await reasonOf(token, { key: { keys: [keys[0]!] }, algorithms }),
        ).toBe("unknownKey");
        expect(
            await reasonOf(token, {
                key: async ({ kid }) => keys.find((item) => item.kid === kid),
                algorithms,
            }),
        ).toBe("valid");
        expect(
            await reasonOf(token, { key: () => undefined, algorithms }),
        ).toBe("unknownKey");
        // The key is for the other algorithm the caller accepts.
        expect(await reasonOf(token, { key: publicPem, algorithms })).toBe(
            "unknownKey",
        );
        await expect(
            check(token, {
                key: () => Promise.reject(new Error("offline")),
                algorithms,
            }),
        ).rejects.toThrow("offline");
    });

    it("takes the keys that Web Crypto exports", async () => {
        const pair = await crypto.subtle.generateKey(
            { name: "ECDSA", namedCurve: "P-256" },
            true,
            ["sign", "verify"],
        );
        const privateJwk = await crypto.subtle.exportKey(
            "jwk",
            pair.privateKey,
        );
        const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
        const token = await signJwt({
            payload: {},
            key: privateJwk,
            algorithm: "ES256",
            keyId: "a",
            expiresIn: 60,
            now,
        });
        const settings = { token, algorithms: ["ES256"], now } as const;

        for (const key of [
            publicJwk,
            { keys: [{ ...publicJwk, kid: "a" }] },
            () => publicJwk,
        ]) {
            expect((await verifyJwt({ ...settings, key })).isValid).toBe(true);
        }

        const incomplete = { ...publicJwk };
        delete incomplete.kty;
        await expect(
            verifyJwt({ ...settings, key: incomplete }),
        ).rejects.toThrow(
            "verifyJwt: key must be a public key for ES256, received an object without kty",
        );
        expect(
            await verifyJwt({ ...settings, key: { keys: [incomplete] } }),
        ).toEqual({ isValid: false, reason: "unknownKey" });
    });

    it("refuses other objects as a key by type", () => {
        expectTypeOf<ArrayBuffer>().not.toExtend<JwtKeyType>();
        expectTypeOf<Date>().not.toExtend<JwtKeyType>();
        expectTypeOf<{ kid: string }>().not.toExtend<JwtKeyType>();
        expectTypeOf<{ kty: number }>().not.toExtend<JwtKeyType>();
    });

    it.each<[string, object]>([
        ["algorithms must be", { algorithms: [] }],
        ["algorithms must be", { algorithms: ["HS256", "RS256"] }],
        ["algorithms must be", { algorithms: ["none"] }],
        ["issuer must be", { issuer: undefined }],
        ["issuer must be", { issuer: [] }],
        ["audience must be", { audience: "" }],
        ["type must be", { type: undefined }],
        ["clockTolerance must be", { clockTolerance: -1 }],
        ["clockTolerance must be", { clockTolerance: Infinity }],
        ["now must be", { now: Number.NaN }],
        ["key must be", { key: undefined }],
        ["key must be", { key: "short" }],
    ])("throws because %s usable: %j", async (message, settings) => {
        await expect(check(forge({ exp: 2000 }), settings)).rejects.toThrow(
            `verifyJwt: ${message}`,
        );
    });
});
