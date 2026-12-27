// eslint-disable-next-line no-restricted-imports -- Node makes the keys and checks the result as a second implementation
import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isPem, readPem } from "./pem.util.js";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

describe("PEM", () => {
    it("wraps an RSA key as PKCS #8", () => {
        const { format, bytes } = readPem(
            "f",
            privateKey.export({ type: "pkcs1", format: "pem" }) as string,
        );

        expect(format).toBe("pkcs8");
        expect(Buffer.from(bytes)).toEqual(
            privateKey.export({ type: "pkcs8", format: "der" }),
        );
    });

    it.each([
        "-----BEGIN PRIVATE KEY-----",
        "-----BEGIN PRIVATE KEY-----\n@@\n-----END PRIVATE KEY-----",
        "-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----",
        "-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PUBLIC KEY-----",
        "-----BEGIN RSA PRIVATE KEY-----\nProc-Type: 4,ENCRYPTED\n\nAAAA\n-----END RSA PRIVATE KEY-----",
    ])("refuses the damaged %j", (text) => {
        expect(isPem(text)).toBe(true);
        expect(() => readPem("f", text)).toThrow("f: key must be one whole");
    });

    it.each(["CERTIFICATE", "EC PRIVATE KEY", "ENCRYPTED PRIVATE KEY"])(
        "says how to convert a %s",
        (label) => {
            const text = `-----BEGIN ${label}-----\nAAAA\n-----END ${label}-----`;

            expect(() => readPem("f", text)).toThrow(
                `received ${label}; openssl`,
            );
        },
    );

    it("does not take a secret for a PEM", () => {
        expect(isPem("a-----BEGIN")).toBe(false);
    });
});
