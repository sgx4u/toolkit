import { describe, expect, it } from "vitest";
import { createSignature, isSignedByAny } from "./signature.util.js";

const secret = "a".repeat(32);

describe("signature utils", () => {
    it("keeps the two purposes apart", async () => {
        const signed = { functionName: "f", text: "x", secret, context: "" };
        const signature = await createSignature({
            ...signed,
            purpose: "value",
        });

        expect(
            await isSignedByAny({
                ...signed,
                purpose: "value",
                signature,
                oldSecrets: [],
            }),
        ).toBe(true);
        expect(
            await isSignedByAny({
                ...signed,
                purpose: "token",
                signature,
                oldSecrets: [],
            }),
        ).toBe(false);
    });
});
