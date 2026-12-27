import { describe, expect, it, vi } from "vitest";
import { derivePasswordHash } from "../utils/password.util.js";
import { verifyPassword } from "./verify-password.js";

// PBKDF2-HMAC-SHA-256 of "passwd" and "salt" with 1 iteration, from RFC 7914,
// its first 32 bytes.
const rfcHash = `$pbkdf2-sha256$i=1$c2FsdA$${Buffer.from("55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc", "hex").toString("base64").replace("=", "")}`;
const salt = "c2FsdHNhbHRzYWx0c2FsdA";
const stored = `$pbkdf2-sha256$i=1000$${salt}$8nX7hwFEzIB8aPajJTYK8weHQc5Ngz0pFVAKvSu4jQA`;
const password = "password";

describe("verifyPassword", () => {
    it("reads a hash of the RFC 7914 vector and asks for a new one", async () => {
        expect(
            await verifyPassword({ password: "passwd", hash: rfcHash }),
        ).toEqual({
            isValid: true,
            needsRehash: true,
        });
    });

    it("sets needsRehash by the count given", async () => {
        expect(
            await verifyPassword({ password, hash: stored, iterations: 1000 }),
        ).toEqual({
            isValid: true,
            needsRehash: false,
        });
        expect(await verifyPassword({ password, hash: stored })).toEqual({
            isValid: true,
            needsRehash: true,
        });
    });

    it.each([
        [16, 32, false],
        [15, 32, true],
        [16, 31, true],
    ])(
        "with a salt of %i bytes and a hash of %i, sets needsRehash to %s",
        async (saltLength, hashLength, needsRehash) => {
            const saltBytes = new Uint8Array(saltLength);
            const derived = await derivePasswordHash({
                functionName: "test",
                password,
                salt: saltBytes,
                iterations: 1000,
                byteLength: hashLength,
            });
            const [saltText, hashText] = [saltBytes, derived].map((bytes) =>
                Buffer.from(bytes).toString("base64").replace(/=+$/, ""),
            );

            expect(
                await verifyPassword({
                    password,
                    hash: `$pbkdf2-sha256$i=1000$${saltText}$${hashText}`,
                    iterations: 1000,
                }),
            ).toEqual({ isValid: true, needsRehash });
        },
    );

    it("refuses a wrong password", async () => {
        expect(
            await verifyPassword({ password: "Password", hash: stored }),
        ).toEqual({
            isValid: false,
            reason: "wrongPassword",
        });
    });

    it("derives nothing for a password over 4096 characters", async () => {
        const derive = vi.spyOn(crypto.subtle, "deriveBits");

        expect(
            await verifyPassword({ password: "p".repeat(4097), hash: stored }),
        ).toEqual({ isValid: false, reason: "wrongPassword" });
        expect(derive).not.toHaveBeenCalled();
        derive.mockRestore();
    });

    it.each([
        "",
        "password",
        "$2b$10$abcdefghijklmnopqrstuv",
        `$pbkdf2-sha256$i=0$${salt}$${"A".repeat(43)}`,
        `$pbkdf2-sha256$i=10000001$${salt}$${"A".repeat(43)}`,
        `$pbkdf2-sha256$i=999999999999$${salt}$${"A".repeat(43)}`,
        `$pbkdf2-sha256$i=1000$${salt}$${"A".repeat(10_000)}`,
        `$pbkdf2-sha256$i=1000$${salt}$${"A".repeat(10)}`,
        `$pbkdf2-sha256$i=1000$A$${"A".repeat(43)}`,
        `$pbkdf2-sha256$i=1000$${salt}$${"A".repeat(25)}`,
    ])("cannot read %#, and derives nothing", async (hash) => {
        const derive = vi.spyOn(crypto.subtle, "deriveBits");

        expect(await verifyPassword({ password, hash })).toEqual({
            isValid: false,
            reason: "unreadableHash",
        });
        expect(derive).not.toHaveBeenCalled();
        derive.mockRestore();
    });

    it("rejects a wrong iterations option", async () => {
        await expect(
            verifyPassword({ password, hash: stored, iterations: 1 }),
        ).rejects.toThrow(/^verifyPassword: iterations/);
    });
});
