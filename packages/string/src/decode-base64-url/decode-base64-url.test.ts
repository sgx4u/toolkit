import { describe, expect, it } from "vitest";
import { encodeBase64Url } from "../encode-base64-url/encode-base64-url.js";
import { decodeBase64Url } from "./decode-base64-url.js";

describe("decodeBase64Url", () => {
    it("decodes unpadded URL-safe Base64", () => {
        expect(decodeBase64Url("aGk")).toBe("hi");
        expect(decodeBase64Url("YQ")).toBe("a");
        expect(decodeBase64Url("YWI")).toBe("ab");
        expect(decodeBase64Url("")).toBe("");
        expect(decodeBase64Url(encodeBase64Url("hello") as string)).toBe(
            "hello",
        );
    });

    it("reads padding and skips line breaks", () => {
        expect(decodeBase64Url("aGk_Pg==")).toBe("hi?>");
        expect(decodeBase64Url("aGk_\r\nPg\n")).toBe("hi?>");
    });

    it("returns undefined for the wrong alphabet, padding, or UTF-8", () => {
        expect(decodeBase64Url("YQ=")).toBeUndefined();
        expect(decodeBase64Url("a+b/")).toBeUndefined();
        expect(decodeBase64Url("abcde")).toBeUndefined();
        expect(decodeBase64Url("_w")).toBeUndefined();
        expect(decodeBase64Url("???")).toBeUndefined();
        expect(decodeBase64Url("\uD800")).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(decodeBase64Url("=".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
