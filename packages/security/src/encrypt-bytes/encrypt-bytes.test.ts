import { describe, expect, it } from "vitest";
import { encryptBytes } from "./encrypt-bytes.js";

const key = "A".repeat(43);

describe("encryptBytes", () => {
    it("adds 29 bytes and does not change its input", async () => {
        const bytes = new Uint8Array([1, 2, 3]);
        const encrypted = await encryptBytes({ bytes, key });

        expect(encrypted).toHaveLength(32);
        expect(encrypted[0]).toBe(1);
        expect(bytes).toEqual(new Uint8Array([1, 2, 3]));
    });

    it("rejects a wrong key", async () => {
        await expect(
            encryptBytes({ bytes: new Uint8Array(), key: "x" }),
        ).rejects.toThrow(/^encryptBytes: key/);
    });

    it("adds 49 bytes with a password, and writes the count", async () => {
        const encrypted = await encryptBytes({
            bytes: new Uint8Array(3),
            password: "p",
            iterations: 1000,
        });

        expect(encrypted).toHaveLength(52);
        expect([...encrypted.subarray(0, 5)]).toEqual([2, 0, 0, 3, 232]);
    });

    it("rejects a password that is not text", async () => {
        await expect(
            encryptBytes({
                bytes: new Uint8Array(),
                password: 5 as unknown as string,
            }),
        ).rejects.toThrow(
            new RangeError(
                "encryptBytes: password must be text, received number",
            ),
        );
    });
});
