import { describe, expect, it, vi } from "vitest";
import { encryptText } from "./encrypt-text.js";
import type { EncryptTextArgumentsType } from "./encrypt-text.type.js";

const key = "A".repeat(43);

describe("encryptText", () => {
    it("writes a version and a different result each time", async () => {
        const first = await encryptText({ text: "secret", key });

        expect(first).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
        expect(await encryptText({ text: "secret", key })).not.toBe(first);
    });

    it("writes the nonce and then AES-256-GCM, with the context", async () => {
        const encrypted = await encryptText({
            text: "secret",
            key,
            context: "c",
        });
        const bytes = Buffer.from(encrypted.slice(3), "base64url");
        const imported = await crypto.subtle.importKey(
            "raw",
            Buffer.from(key, "base64url"),
            "AES-GCM",
            false,
            ["decrypt"],
        );
        const text = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: bytes.subarray(0, 12),
                additionalData: new TextEncoder().encode("c"),
            },
            imported,
            bytes.subarray(12),
        );

        expect(new TextDecoder().decode(text)).toBe("secret");
    });

    it.each(["", "short", "A".repeat(64), "not base64 at all!"])(
        "rejects the key %j",
        async (wrong) => {
            await expect(
                encryptText({ text: "a", key: wrong }),
            ).rejects.toThrow(
                new RangeError(
                    "encryptText: key must be 32 bytes as Base64 text, such as generateEncryptionKey returns",
                ),
            );
        },
    );

    it("refuses text that is cut inside a character", async () => {
        await expect(
            encryptText({ text: "Sam 😀".slice(0, 5), key }),
        ).rejects.toThrow("encryptText: text must be whole characters");
    });

    it("writes the version, the count, the salt, the nonce and AES-256-GCM under PBKDF2", async () => {
        const encrypted = await encryptText({
            text: "secret",
            password: "cafe\u0301",
            iterations: 1000,
            context: "c",
        });
        expect(encrypted).toMatch(/^v2\.[A-Za-z0-9_-]+$/);

        const body = Buffer.from(encrypted.slice(3), "base64url");
        const header = Buffer.concat([Buffer.from([2]), body.subarray(0, 20)]);
        expect(header.readUInt32BE(1)).toBe(1000);

        const material = await crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode("caf\u00e9"),
            "PBKDF2",
            false,
            ["deriveKey"],
        );
        const derived = await crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                hash: "SHA-256",
                salt: header.subarray(5),
                iterations: 1000,
            },
            material,
            { name: "AES-GCM", length: 256 },
            false,
            ["decrypt"],
        );
        const text = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: body.subarray(20, 32),
                additionalData: Buffer.concat([header, Buffer.from("c")]),
            },
            derived,
            body.subarray(32),
        );

        expect(new TextDecoder().decode(text)).toBe("secret");
    });

    it("uses 600,000 iterations by default, and a new salt each time", async () => {
        const first = await encryptText({ text: "a", password: "p" });
        const second = await encryptText({ text: "a", password: "p" });
        const [one, two] = [first, second].map((result) =>
            Buffer.from(result.slice(3), "base64url"),
        );

        expect(one!.readUInt32BE(0)).toBe(600_000);
        expect(one!.subarray(4, 20)).not.toEqual(two!.subarray(4, 20));
    });

    it.each([0, 999, 1000.5, 10_000_001, Number.NaN])(
        "rejects %d iterations",
        async (iterations) => {
            await expect(
                encryptText({ text: "a", password: "p", iterations }),
            ).rejects.toThrow(/^encryptText: iterations/);
        },
    );

    it("rejects a password of more than 4096 characters", async () => {
        await expect(
            encryptText({ text: "a", password: "p".repeat(4097) }),
        ).rejects.toThrow(
            new RangeError(
                "encryptText: password must be at most 4096 characters, received 4097",
            ),
        );
    });

    it("needs exactly one of key and password", async () => {
        const both = { text: "a", key, password: "p" };
        const neither = { text: "a" };

        await expect(
            encryptText(both as unknown as EncryptTextArgumentsType),
        ).rejects.toThrow(
            new RangeError(
                "encryptText: key or password must be given, and not both, received both",
            ),
        );
        await expect(
            encryptText(neither as unknown as EncryptTextArgumentsType),
        ).rejects.toThrow(
            new RangeError(
                "encryptText: key or password must be given, and not both, received neither",
            ),
        );
    });

    it("says so when the runtime refuses the count", async () => {
        const derive = vi
            .spyOn(crypto.subtle, "deriveBits")
            .mockRejectedValue(new Error("too many"));

        await expect(encryptText({ text: "a", password: "p" })).rejects.toThrow(
            "encryptText: this runtime refused 600000 PBKDF2 iterations (too many)",
        );
        derive.mockRestore();
    });
});
