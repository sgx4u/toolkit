import { describe, expect, it } from "vitest";
import { encryptBytes } from "../encrypt-bytes/encrypt-bytes.js";
import { decryptBytes } from "./decrypt-bytes.js";

const key = "A".repeat(43);
const newKey = "H".repeat(43);

describe("decryptBytes", () => {
    it("gives the bytes back, from an ArrayBuffer and a view", async () => {
        const bytes = new Uint8Array([0, 1, 254, 255]);
        const encrypted = await encryptBytes({
            bytes: bytes.buffer,
            key,
            context: "file:1",
        });
        const padded = new Uint8Array(encrypted.length + 2);
        padded.set(encrypted, 1);

        expect(
            await decryptBytes({
                encrypted: padded.subarray(1, -1),
                key: newKey,
                oldKeys: [key],
                context: "file:1",
            }),
        ).toEqual(bytes);
    });

    it("gives undefined for a cut result, another version and a wrong key", async () => {
        const encrypted = await encryptBytes({ bytes: new Uint8Array(8), key });
        const other = encrypted.slice();
        other[0] = 2;

        for (const wrong of [
            encrypted.subarray(0, -1),
            encrypted.subarray(0, 10),
            other,
            new Uint8Array(),
        ]) {
            expect(
                await decryptBytes({ encrypted: wrong, key }),
            ).toBeUndefined();
        }
        expect(await decryptBytes({ encrypted, key: newKey })).toBeUndefined();
    });

    it("rejects a wrong key", async () => {
        await expect(
            decryptBytes({ encrypted: new Uint8Array(), key: "x" }),
        ).rejects.toThrow(/^decryptBytes: key/);
    });

    it("gives the bytes back with a password", async () => {
        const bytes = new Uint8Array([0, 1, 254, 255]);
        const encrypted = await encryptBytes({
            bytes,
            password: "p",
            iterations: 1000,
            context: "file:1",
        });

        expect(
            await decryptBytes({
                encrypted: encrypted.buffer,
                password: "p",
                context: "file:1",
            }),
        ).toEqual(bytes);
        for (const wrong of [
            encrypted.subarray(0, -1),
            encrypted.subarray(0, 10),
        ]) {
            expect(
                await decryptBytes({ encrypted: wrong, password: "p" }),
            ).toBeUndefined();
        }
        expect(await decryptBytes({ encrypted, key })).toBeUndefined();
    });
});
