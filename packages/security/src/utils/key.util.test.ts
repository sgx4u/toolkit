// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { JwtKeyType } from "../types/jwt.type.js";
import { importJwtKey } from "./key.util.js";

const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 });
const weakRsa = generateKeyPairSync("rsa", { modulusLength: 1024 });
const p256 = generateKeyPairSync("ec", { namedCurve: "P-256" });
const publicPem = rsa.publicKey.export({ type: "spki", format: "pem" });
const privatePem = rsa.privateKey.export({ type: "pkcs8", format: "pem" });
const load = (
    key: unknown,
    algorithm: string,
    usage: "sign" | "verify" = "verify",
) =>
    importJwtKey({
        functionName: "f",
        key: key as JwtKeyType,
        algorithm,
        usage,
    });

describe("importJwtKey", () => {
    it.each<[string, unknown, string, "sign" | "verify", string]>([
        [
            "the text of a public key as a secret",
            publicPem,
            "HS256",
            "verify",
            "f: key must be a shared secret for HS256, received a PEM PUBLIC KEY",
        ],
        [
            "a PEM whose first line is cut",
            "-----BEGIN PUB",
            "HS256",
            "verify",
            "f: key must be a shared secret for HS256, received a PEM text",
        ],
        [
            "a short secret",
            "short",
            "HS256",
            "verify",
            "f: key must be at least 32 bytes for HS256, received a text of 5 bytes",
        ],
        [
            "a secret for a public key",
            "s".repeat(32),
            "RS256",
            "verify",
            "f: key must be a public key for RS256, received a text of 32 bytes",
        ],
        [
            "a private key that has to verify",
            privatePem,
            "RS256",
            "verify",
            "f: key must be a public key for RS256, received a PEM PRIVATE KEY",
        ],
        [
            "a public key that has to sign",
            publicPem,
            "RS256",
            "sign",
            "f: key must be a private key for RS256, received a PEM PUBLIC KEY",
        ],
        [
            "a public JSON Web Key that has to sign",
            rsa.publicKey.export({ format: "jwk" }),
            "RS256",
            "sign",
            "f: key must be a private key for RS256, received a JSON Web Key of the type RSA",
        ],
        [
            "another curve",
            p256.publicKey.export({ format: "jwk" }),
            "ES384",
            "verify",
            "f: key must be a public key for ES384, received a JSON Web Key of the type EC",
        ],
        [
            "a small RSA key",
            weakRsa.publicKey.export({ format: "jwk" }),
            "RS256",
            "verify",
            "f: key must be an RSA key of at least 2048 bits for RS256, received a JSON Web Key of the type RSA",
        ],
        [
            "a missing key",
            undefined,
            "HS256",
            "sign",
            "f: key must be a shared secret for HS256, received undefined",
        ],
        [
            "null",
            null,
            "RS256",
            "verify",
            "f: key must be a public key for RS256, received null",
        ],
    ])("refuses %s", async (_, key, algorithm, usage, message) => {
        await expect(load(key, algorithm, usage)).rejects.toThrow(
            new RangeError(message),
        );
    });

    it("refuses a damaged key without showing it", async () => {
        const damaged = (privatePem as string).replace("\nMII", "\nMIA");
        const error: unknown = await load(damaged, "RS256", "sign").catch(
            (reason: unknown) => reason,
        );

        expect(error).toBeInstanceOf(RangeError);
        expect(String(error)).toMatch(/received a PEM PRIVATE KEY$/);
        await expect(load({ kty: "oct" }, "HS256")).rejects.toThrow(
            "must hold its secret in k",
        );
    });

    it("refuses a CryptoKey of another algorithm or usage", async () => {
        const key = await load(publicPem, "RS256");

        await expect(load(key, "RS256")).resolves.toBe(key);
        await expect(load(key, "RS384")).rejects.toThrow(RangeError);
        await expect(load(key, "PS256")).rejects.toThrow(RangeError);
        await expect(load(key, "RS256", "sign")).rejects.toThrow(
            "f: key must be a CryptoKey that can sign for RS256, received a public CryptoKey of RSASSA-PKCS1-v1_5",
        );
    });

    it.each<[string, unknown]>([
        ["as bytes", Buffer.from(publicPem)],
        ["in quotes", `"${publicPem as string}"`],
        ["under a comment", `# key\n${publicPem as string}`],
        [
            "in a JSON Web Key",
            { kty: "oct", k: Buffer.from(publicPem).toString("base64url") },
        ],
    ])("refuses a public key %s as a secret", async (_, key) => {
        await expect(load(key, "HS256")).rejects.toThrow(
            "f: key must be a shared secret for HS256",
        );
    });

    it("refuses a CryptoKey of a short secret", async () => {
        const key = await crypto.subtle.importKey(
            "raw",
            new Uint8Array(31),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["verify"],
        );

        await expect(load(key, "HS256")).rejects.toThrow("at least 32 bytes");
    });

    it("reads a secret as text, bytes and a JSON Web Key", async () => {
        const text = "s".repeat(32);
        const k = Buffer.from(text).toString("base64url");
        for (const key of [text, Buffer.from(text), { kty: "oct", k }]) {
            const imported = await load(key, "HS256", "sign");
            expect(imported.type).toBe("secret");
        }
    });

    it("verifies with the public half of a private JSON Web Key", async () => {
        const key = await load(
            { ...p256.privateKey.export({ format: "jwk" }), use: "enc" },
            "ES256",
        );

        expect(key.type).toBe("public");
    });
});
