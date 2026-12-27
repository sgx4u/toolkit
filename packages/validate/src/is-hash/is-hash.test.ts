import { describe, expect, it } from "vitest";
import { isHash } from "./is-hash.js";
import type { HashAlgorithmType, HashEncodingType } from "./is-hash.type.js";

describe("isHash", () => {
    it("checks the hexadecimal length of each algorithm", () => {
        const lengths: [HashAlgorithmType, number][] = [
            ["md5", 32],
            ["sha1", 40],
            ["sha256", 64],
            ["sha384", 96],
            ["sha512", 128],
        ];
        for (const [algorithm, length] of lengths) {
            expect(isHash({ text: "a".repeat(length), algorithm })).toBe(true);
            expect(isHash({ text: "A".repeat(length), algorithm })).toBe(true);
            expect(isHash({ text: "a".repeat(length - 1), algorithm })).toBe(
                false,
            );
            expect(isHash({ text: "a".repeat(length + 1), algorithm })).toBe(
                false,
            );
            expect(isHash({ text: "g".repeat(length), algorithm })).toBe(false);
        }
    });

    it("reads a Base64 digest", () => {
        expect(
            isHash({
                text: "1B2M2Y8AsgTpgAmY7PhCfg==",
                algorithm: "md5",
                encoding: "base64",
            }),
        ).toBe(true);
        expect(
            isHash({
                text: "1B2M2Y8AsgTpgAmY7PhCfg",
                algorithm: "md5",
                encoding: "base64",
            }),
        ).toBe(false);
        expect(
            isHash({
                text: "1B2M2Y8AsgTpgAmY7PhCfg",
                algorithm: "md5",
                encoding: "base64url",
            }),
        ).toBe(true);
        expect(
            isHash({
                text: "d41d8cd98f00b204e9800998ecf8427e",
                algorithm: "md5",
                encoding: "hex",
            }),
        ).toBe(true);
    });

    it("rejects empty text", () => {
        expect(isHash({ text: "", algorithm: "md5" })).toBe(false);
    });

    it("gives false for an algorithm or encoding outside the types", () => {
        const text = "a".repeat(64);
        for (const algorithm of ["sha224", "sha3-256", "", "constructor"]) {
            expect(
                isHash({ text, algorithm: algorithm as HashAlgorithmType }),
            ).toBe(false);
        }
        for (const encoding of ["base32", "", "HEX"]) {
            expect(
                isHash({
                    text,
                    algorithm: "sha256",
                    encoding: encoding as HashEncodingType,
                }),
            ).toBe(false);
        }
    });
});
