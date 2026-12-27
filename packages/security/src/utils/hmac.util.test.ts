import { describe, expect, it } from "vitest";
import { computeHmac } from "./hmac.util.js";

describe("computeHmac", () => {
    it("matches RFC 2202 with SHA-1", async () => {
        const digest = await computeHmac({
            functionName: "f",
            data: new TextEncoder().encode("what do ya want for nothing?"),
            secret: new TextEncoder().encode("Jefe"),
            algorithm: "SHA-1",
        });

        expect(Buffer.from(digest).toString("hex")).toBe(
            "effcdf6ae5eb2fa2d27416d5f184df9c259a7c79",
        );
    });
});
