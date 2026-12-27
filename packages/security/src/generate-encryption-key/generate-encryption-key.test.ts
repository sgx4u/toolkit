import { describe, expect, it } from "vitest";
import { generateEncryptionKey } from "./generate-encryption-key.js";

describe("generateEncryptionKey", () => {
    it("gives 32 random bytes as URL-safe Base64", () => {
        const key = generateEncryptionKey();

        expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(generateEncryptionKey()).not.toBe(key);
    });
});
