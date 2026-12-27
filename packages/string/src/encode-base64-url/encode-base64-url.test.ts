import { describe, expect, it } from "vitest";
import { decodeBase64Url } from "../decode-base64-url/decode-base64-url.js";
import { encodeBase64Url } from "./encode-base64-url.js";

describe("encodeBase64Url", () => {
    it("encodes text without padding", () => {
        expect(encodeBase64Url("hi")).toBe("aGk");
        expect(encodeBase64Url("a")).toBe("YQ");
        expect(encodeBase64Url("ab")).toBe("YWI");
        expect(encodeBase64Url("")).toBe("");
        expect(encodeBase64Url("\u0000\u0001\u0002\u0003")).toBe("AAECAw");
        expect(decodeBase64Url(encodeBase64Url("😀") as string)).toBe("😀");
    });

    it("encodes unicode text", () => {
        expect(encodeBase64Url("👨‍👩‍👧")).toBe("8J-RqOKAjfCfkanigI3wn5Gn");
        expect(encodeBase64Url("e\u0301")).toBe("ZcyB");
        expect(encodeBase64Url("\uD800")).toBe("77-9");
    });

    it("writes bytes as they are", () => {
        expect(encodeBase64Url(new Uint8Array([251, 255]))).toBe("-_8");
    });

    it("writes the bytes of an ArrayBuffer", () => {
        const buffer = new Uint8Array([137, 80]).buffer;
        expect(encodeBase64Url(buffer)).toBe("iVA");
        expect(encodeBase64Url(new ArrayBuffer(0))).toBe("");
    });
});
