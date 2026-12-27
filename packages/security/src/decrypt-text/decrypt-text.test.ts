import { describe, expect, it, vi } from "vitest";
import { encryptBytes } from "../encrypt-bytes/encrypt-bytes.js";
import { encryptText } from "../encrypt-text/encrypt-text.js";
import { decryptText } from "./decrypt-text.js";
import type { DecryptTextArgumentsType } from "./decrypt-text.type.js";

const key = "A".repeat(43);
const newKey = "H".repeat(43);

describe("decryptText", () => {
    it.each(["secret", "", "héllo 👋", "\uFEFFmarked", "x".repeat(100_000)])(
        "gives the text back (%#)",
        async (text) => {
            const encrypted = await encryptText({ text, key });

            expect(await decryptText({ encrypted, key })).toBe(text);
        },
    );

    it("reads a standard Base64 key", async () => {
        const encrypted = await encryptText({ text: "a", key });
        const padded = Buffer.from(key, "base64url").toString("base64");

        expect(await decryptText({ encrypted, key: padded })).toBe("a");
    });

    it("needs the same context", async () => {
        const encrypted = await encryptText({
            text: "a",
            key,
            context: "user:1",
        });

        expect(await decryptText({ encrypted, key, context: "user:1" })).toBe(
            "a",
        );
        expect(
            await decryptText({ encrypted, key, context: "user:2" }),
        ).toBeUndefined();
        expect(await decryptText({ encrypted, key })).toBeUndefined();
    });

    it("tries the old keys", async () => {
        const encrypted = await encryptText({ text: "a", key });

        expect(await decryptText({ encrypted, key: newKey })).toBeUndefined();
        expect(
            await decryptText({ encrypted, key: newKey, oldKeys: [key] }),
        ).toBe("a");
    });

    it("refuses a change to any byte", async () => {
        const bytes = Buffer.from(
            (await encryptText({ text: "abc", key })).slice(3),
            "base64url",
        );
        for (let index = 0; index < bytes.length; index += 1) {
            const changed = Buffer.from(bytes);
            changed[index]! ^= 1;

            expect(
                await decryptText({
                    encrypted: `v1.${changed.toString("base64url")}`,
                    key,
                }),
            ).toBeUndefined();
        }
    });

    it("passes over padding, spaces and line breaks", async () => {
        const encrypted = await encryptText({ text: "a", key });
        const padding = "=".repeat((4 - (encrypted.slice(3).length % 4)) % 4);
        expect(padding).not.toBe("");

        for (const changed of [
            `${encrypted}${padding}`,
            `${encrypted.slice(0, 10)} \r\n${encrypted.slice(10)}`,
            `${encrypted}\n`,
        ]) {
            expect(await decryptText({ encrypted: changed, key })).toBe("a");
        }
    });

    it.each(["", "v1.", "v1.AAAA", "v2.AAAA", "v1.!!!", "plain text"])(
        "gives undefined for %j",
        async (encrypted) => {
            expect(await decryptText({ encrypted, key })).toBeUndefined();
        },
    );

    it("gives undefined for bytes that are not text", async () => {
        const bytes = await encryptBytes({ bytes: new Uint8Array([255]), key });
        const encrypted = `v1.${Buffer.from(bytes.subarray(1)).toString("base64url")}`;

        expect(await decryptText({ encrypted, key })).toBeUndefined();
    });

    it("rejects a wrong key, old ones included", async () => {
        await expect(decryptText({ encrypted: "x", key: "x" })).rejects.toThrow(
            /^decryptText: key/,
        );
        await expect(
            decryptText({ encrypted: "x", key, oldKeys: ["x"] }),
        ).rejects.toThrow(/^decryptText: oldKeys/);
    });

    it.each(["secret", "", "héllo 👋", "x".repeat(100_000)])(
        "gives the text back with a password (%#)",
        async (text) => {
            const password = "correct horse";
            const encrypted = await encryptText({
                text,
                password,
                iterations: 1000,
            });

            expect(await decryptText({ encrypted, password })).toBe(text);
        },
    );

    it.each(["пароль", "密码 123", "pass word 👋", ""])(
        "takes the password %j",
        async (password) => {
            const encrypted = await encryptText({
                text: "a",
                password,
                iterations: 1000,
            });

            expect(await decryptText({ encrypted, password })).toBe("a");
        },
    );

    it("reads a password typed in the other Unicode form", async () => {
        const encrypted = await encryptText({
            text: "a",
            password: "caf\u00e9",
            iterations: 1000,
        });

        expect(await decryptText({ encrypted, password: "cafe\u0301" })).toBe(
            "a",
        );
    });

    it("gives undefined for a wrong password or context", async () => {
        const encrypted = await encryptText({
            text: "a",
            password: "p",
            context: "c",
            iterations: 1000,
        });

        expect(
            await decryptText({ encrypted, password: "p", context: "c" }),
        ).toBe("a");
        expect(
            await decryptText({ encrypted, password: "q", context: "c" }),
        ).toBeUndefined();
        expect(await decryptText({ encrypted, password: "p" })).toBeUndefined();
    });

    it("does not mix keys and passwords", async () => {
        const withKey = await encryptText({ text: "a", key });
        const withPassword = await encryptText({
            text: "a",
            password: key,
            iterations: 1000,
        });

        expect(
            await decryptText({ encrypted: withKey, password: key }),
        ).toBeUndefined();
        expect(
            await decryptText({ encrypted: withPassword, key }),
        ).toBeUndefined();
        expect(
            await decryptText({
                encrypted: `v1.${withPassword.slice(3)}`,
                key,
            }),
        ).toBeUndefined();
    });

    it("still reads a stored v1 result", async () => {
        expect(
            await decryptText({
                encrypted: "v1.uCHZcqp34Hm9528-eIr-ucG1q07SK96s842gVOEKTkgsQA",
                key,
            }),
        ).toBe("secret");
    });

    it("refuses a change to any byte of a password result", async () => {
        const body = Buffer.from(
            (
                await encryptText({
                    text: "abc",
                    password: "p",
                    iterations: 1000,
                })
            ).slice(3),
            "base64url",
        );
        // Byte 0 is the top of the count: a change there asks for too much.
        for (let index = 0; index < body.length; index += 1) {
            const changed = Buffer.from(body);
            changed[index]! ^= 1;

            expect(
                await decryptText({
                    encrypted: `v2.${changed.toString("base64url")}`,
                    password: "p",
                }),
            ).toBeUndefined();
        }
    });

    it.each([0, 10_000_001, 4_294_967_295])(
        "derives nothing for a count of %d",
        async (count) => {
            const body = Buffer.alloc(60);
            body.writeUInt32BE(count, 0);
            const derive = vi.spyOn(crypto.subtle, "deriveBits");

            expect(
                await decryptText({
                    encrypted: `v2.${body.toString("base64url")}`,
                    password: "p",
                }),
            ).toBeUndefined();
            expect(derive).not.toHaveBeenCalled();
            derive.mockRestore();
        },
    );

    it("derives nothing for a password that cannot be right", async () => {
        const encrypted = await encryptText({
            text: "a",
            password: "p",
            iterations: 1000,
        });
        const derive = vi.spyOn(crypto.subtle, "deriveBits");

        for (const password of ["p".repeat(4097), null, 5]) {
            expect(
                await decryptText({
                    encrypted,
                    password: password as unknown as string,
                }),
            ).toBeUndefined();
        }
        expect(derive).not.toHaveBeenCalled();
        derive.mockRestore();
    });

    it.each([{ key }, { password: "p" }])(
        "refuses a context that is not text, also for text it cannot read (%o)",
        async (secret) => {
            await expect(
                decryptText({
                    encrypted: "x",
                    ...secret,
                    context: null as unknown as string,
                }),
            ).rejects.toThrow(/^decryptText: context must be text or bytes/);
        },
    );

    it("needs exactly one of key and password", async () => {
        for (const argument of [
            { encrypted: "x" },
            { encrypted: "x", key, password: "p" },
        ]) {
            await expect(
                decryptText(argument as unknown as DecryptTextArgumentsType),
            ).rejects.toThrow(/^decryptText: key or password must be given/);
        }
    });
});
