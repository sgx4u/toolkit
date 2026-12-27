import { describe, expect, it } from "vitest";
import { formatOneTimePasswordUri } from "./format-one-time-password-uri.js";

const secret = "JBSWY3DPEHPK3PXP";

describe("formatOneTimePasswordUri", () => {
    it("writes the issuer in the label and as a parameter", () => {
        expect(
            formatOneTimePasswordUri({
                secret,
                accountName: "asha@example.com",
                issuer: "My App",
            }),
        ).toBe(
            "otpauth://totp/My%20App:asha%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=My%20App",
        );
    });

    it("writes settings that are not the default", () => {
        expect(
            formatOneTimePasswordUri({
                secret,
                accountName: "a",
                digits: 8,
                period: 60,
                algorithm: "SHA-256",
            }),
        ).toBe(
            "otpauth://totp/a?secret=JBSWY3DPEHPK3PXP&algorithm=SHA256&digits=8&period=60",
        );
    });

    it("writes a counter-based URI", () => {
        expect(
            formatOneTimePasswordUri({ secret, accountName: "a", counter: 0 }),
        ).toBe("otpauth://hotp/a?secret=JBSWY3DPEHPK3PXP&counter=0");
    });

    it("writes bytes as Base32 without padding", () => {
        const bytes = new TextEncoder().encode("12345678901");

        expect(
            formatOneTimePasswordUri({ secret: bytes, accountName: "a" }),
        ).toBe(`otpauth://totp/a?secret=${"GEZDGNBVGY3TQOJQ"}GE`);
    });

    it("does not throw on half a surrogate pair", () => {
        expect(
            formatOneTimePasswordUri({ secret, accountName: "\uD800" }),
        ).toContain("%EF%BF%BD");
    });

    it.each([
        { accountName: "" },
        { accountName: "a:b" },
        { accountName: "a", issuer: "" },
        { accountName: "a", issuer: "x:y" },
        { accountName: "a", digits: 10 },
        { accountName: "a", period: 0 },
        { accountName: "a", counter: -1 },
        { accountName: "a", secret: "!" },
    ])("throws for %j", (wrong) => {
        expect(() => formatOneTimePasswordUri({ secret, ...wrong })).toThrow(
            /^formatOneTimePasswordUri: /,
        );
    });
});
