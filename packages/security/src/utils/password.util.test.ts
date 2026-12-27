import { describe, expect, it } from "vitest";
import { derivePasswordHash } from "./password.util.js";

describe("derivePasswordHash", () => {
    it("matches the RFC 7914 vector", async () => {
        const hash = await derivePasswordHash({
            functionName: "f",
            password: "passwd",
            salt: new TextEncoder().encode("salt"),
            iterations: 1,
            byteLength: 32,
        });

        expect(Buffer.from(hash).toString("hex")).toBe(
            "55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc",
        );
    });
});
