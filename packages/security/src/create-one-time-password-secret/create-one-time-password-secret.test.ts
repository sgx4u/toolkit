import { describe, expect, it } from "vitest";
import { createOneTimePasswordSecret } from "./create-one-time-password-secret.js";

describe("createOneTimePasswordSecret", () => {
    it("gives 20 random bytes as Base32 without padding", () => {
        const secret = createOneTimePasswordSecret();

        expect(secret).toMatch(/^[A-Z2-7]{32}$/);
        expect(createOneTimePasswordSecret()).not.toBe(secret);
    });
});
