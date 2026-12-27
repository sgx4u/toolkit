import { describe, expect, it } from "vitest";
import { encodeBase64 } from "../encode-base64/encode-base64.js";
import { decodeBase64 } from "./decode-base64.js";

describe("decodeBase64", () => {
    it("decodes padded and unpadded standard Base64", () => {
        expect(decodeBase64("aGk=")).toBe("hi");
        expect(decodeBase64("aGk")).toBe("hi");
        expect(decodeBase64("YQ==")).toBe("a");
        expect(decodeBase64("YQ")).toBe("a");
        expect(decodeBase64("")).toBe("");
        expect(decodeBase64(encodeBase64("😀") as string)).toBe("😀");
        expect(decodeBase64("77u/YQ==")).toBe("\ufeffa");
    });

    it("skips line breaks and spaces", () => {
        expect(decodeBase64("aGVs\nbG8=")).toBe("hello");
        expect(decodeBase64("aGk=\n")).toBe("hi");
    });

    it("returns undefined for text that is not standard Base64", () => {
        expect(decodeBase64("@@@")).toBeUndefined();
        expect(decodeBase64("YQ=")).toBeUndefined();
        expect(decodeBase64("YWI==")).toBeUndefined();
        expect(decodeBase64("A===")).toBeUndefined();
        expect(decodeBase64("A")).toBeUndefined();
        expect(decodeBase64("YQ=a")).toBeUndefined();
        expect(decodeBase64("a-b_")).toBeUndefined();
        expect(decodeBase64("/w==")).toBeUndefined();
        expect(decodeBase64("👨‍👩‍👧")).toBeUndefined();
        expect(decodeBase64("\uD800")).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(decodeBase64("!".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
