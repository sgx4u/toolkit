// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import {
    constants,
    createHmac,
    generateKeyPairSync,
    verify,
} from "node:crypto";
// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import type { KeyObject } from "node:crypto";
import { describe, expect, expectTypeOf, it } from "vitest";
import { decodeJwt } from "../decode-jwt/decode-jwt.js";
import type { JwtAlgorithmType, JwtKeyType } from "../types/jwt.type.js";
import { signJwt } from "./sign-jwt.js";
import type { SignJwtArgumentsType } from "./sign-jwt.type.js";

const secret = "s".repeat(32);
const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
/** A key pair of any kind. */
type PairType = Record<"privateKey" | "publicKey", KeyObject>;

const curve = (namedCurve: string) => generateKeyPairSync("ec", { namedCurve });
const p256 = curve("P-256");
const ed25519 = generateKeyPairSync("ed25519");
const pkcs8 = (pair: PairType): string =>
    pair.privateKey.export({ type: "pkcs8", format: "pem" }) as string;

describe("signJwt", () => {
    it("writes the header, the claims and an HMAC", async () => {
        const token = await signJwt({
            payload: { sub: "42", role: "admin" },
            key: secret,
            algorithm: "HS256",
            expiresIn: 60,
            now: 1_000_999,
        });
        const [header, payload, signature] = token.split(".");

        expect(decodeJwt(token)).toEqual({
            header: { alg: "HS256", typ: "JWT" },
            payload: { sub: "42", role: "admin", iat: 1000, exp: 1060 },
        });
        expect(signature).toBe(
            createHmac("sha256", secret)
                .update(`${header}.${payload}`)
                .digest("base64url"),
        );
    });

    it.each<[JwtAlgorithmType, string | null, PairType]>([
        ["RS256", "sha256", rsa],
        ["RS384", "sha384", rsa],
        ["RS512", "sha512", rsa],
        ["PS256", "sha256", rsa],
        ["PS384", "sha384", rsa],
        ["PS512", "sha512", rsa],
        ["ES256", "sha256", p256],
        ["ES384", "sha384", curve("P-384")],
        ["ES512", "sha512", curve("P-521")],
        ["EdDSA", null, ed25519],
        ["Ed25519", null, ed25519],
    ])("signs with %s as Node checks it", async (algorithm, hash, pair) => {
        const token = await signJwt({
            payload: {},
            key: pkcs8(pair),
            algorithm,
            expiresIn: 60,
        });
        const end = token.lastIndexOf(".");

        expect(
            verify(
                hash,
                Buffer.from(token.slice(0, end)),
                {
                    key: pair.publicKey,
                    ...(algorithm.startsWith("PS") && {
                        padding: constants.RSA_PKCS1_PSS_PADDING,
                        saltLength: constants.RSA_PSS_SALTLEN_DIGEST,
                    }),
                    ...(algorithm.startsWith("ES") && {
                        dsaEncoding: "ieee-p1363" as const,
                    }),
                },
                Buffer.from(token.slice(end + 1), "base64url"),
            ),
        ).toBe(true);
    });

    it("takes every form of a private key", async () => {
        const jwk = rsa.privateKey.export({ format: "jwk" });
        const cryptoKey = await crypto.subtle.importKey(
            "jwk",
            jwk,
            { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
            false,
            ["sign"],
        );
        const pkcs1 = rsa.privateKey.export({ type: "pkcs1", format: "pem" });
        const keys: JwtKeyType[] = [
            pkcs8(rsa),
            pkcs1 as string,
            pkcs8(rsa).replaceAll("\n", "\\n"),
            `\n${pkcs8(rsa).replaceAll("\n", "\r\n")}`,
            jwk,
            cryptoKey,
        ];
        const tokens = await Promise.all(
            keys.map((key) =>
                signJwt({
                    payload: { sub: "1" },
                    key,
                    algorithm: "RS256",
                    expiresIn: 60,
                    now: 0,
                }),
            ),
        );

        // RS256 has no random part, so every form gives the same token.
        expect(new Set(tokens).size).toBe(1);
    });

    it("names the key and the type, and keeps an iat of the caller", async () => {
        const jwk = { ...p256.privateKey.export({ format: "jwk" }), kid: "a" };
        const sign = (keyId?: string) =>
            signJwt({
                payload: { iat: 40 },
                key: jwk,
                algorithm: "ES256",
                expiresIn: 60,
                type: "at+jwt",
                now: 100_000,
                ...(keyId !== undefined && { keyId }),
            });

        expect(decodeJwt(await sign())).toEqual({
            header: { alg: "ES256", typ: "at+jwt", kid: "a" },
            payload: { iat: 40, exp: 160 },
        });
        expect(decodeJwt(await sign("b"))?.header).toMatchObject({ kid: "b" });
    });

    it.each([0, -1, 1.5, Number.NaN, Infinity])(
        "refuses an expiry of %s seconds",
        async (expiresIn) => {
            await expect(
                signJwt({
                    payload: {},
                    key: secret,
                    algorithm: "HS256",
                    expiresIn,
                }),
            ).rejects.toThrow(/^signJwt: expiresIn must be a whole number/);
        },
    );

    it("types the claims", () => {
        type PayloadType = SignJwtArgumentsType["payload"];

        expectTypeOf<{ sub: string; role: string }>().toExtend<PayloadType>();
        expectTypeOf<{ sub: number }>().not.toExtend<PayloadType>();
        expectTypeOf<{ iat: string }>().not.toExtend<PayloadType>();
        expectTypeOf<{ nbf: Date }>().not.toExtend<PayloadType>();
        expectTypeOf<{ exp: number }>().not.toExtend<PayloadType>();
    });

    it("refuses exp in the payload and an unknown algorithm", async () => {
        const settings = {
            payload: {},
            key: secret,
            algorithm: "HS256",
            expiresIn: 60,
        } as const;

        await expect(
            signJwt({ ...settings, payload: { exp: 1 } as never }),
        ).rejects.toThrow("signJwt: payload must not hold exp");
        await expect(
            signJwt({ ...settings, algorithm: "none" as never }),
        ).rejects.toThrow(RangeError);
    });
});
