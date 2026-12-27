import { describe, expect, it } from "vitest";
import { signValue } from "./sign-value.js";

const secret = "a".repeat(32);

describe("signValue", () => {
    it("adds a signature to the value", async () => {
        expect(await signValue({ value: "user:42", secret })).toBe(
            "user:42.2HbdIXYlzMJr7LMBthrB9Blwj45MMmwNZogQiHq_BHk",
        );
    });

    it("rejects a short secret without printing it", async () => {
        await expect(
            signValue({ value: "a", secret: "hunter2" }),
        ).rejects.toThrow(
            new RangeError(
                "signValue: secret must be at least 32 bytes, received 7",
            ),
        );
    });

    it("refuses a value that is not text", async () => {
        await expect(
            signValue({ value: 5 as unknown as string, secret }),
        ).rejects.toThrow("signValue: value must be text");
    });

    it("refuses a value cut inside a character", async () => {
        await expect(signValue({ value: "ab\ud800", secret })).rejects.toThrow(
            new RangeError(
                "signValue: value must be whole characters, received text cut inside one",
            ),
        );
        expect(await signValue({ value: "ab😀", secret })).toMatch(/^ab😀\./);
    });

    it("signs as before with an empty context", async () => {
        expect(await signValue({ value: "user:42", secret, context: "" })).toBe(
            "user:42.2HbdIXYlzMJr7LMBthrB9Blwj45MMmwNZogQiHq_BHk",
        );
    });

    it("signs the byte length of a context, the context and the value", async () => {
        // HMAC-SHA-256 of "sgx4u.value.v2:3:héuser:42"; "hé" is 3 bytes.
        expect(
            await signValue({ value: "user:42", secret, context: "hé" }),
        ).toBe("user:42.19e2tTqgYno6u8MRzxqGanoxrOBKxzGZJ3f1M8mav6s");
    });

    it("refuses a context that is not text", async () => {
        await expect(
            signValue({
                value: "a",
                secret,
                context: 5 as unknown as string,
            }),
        ).rejects.toThrow(
            new RangeError(
                "signValue: context must be text or bytes, received number",
            ),
        );
    });
});
