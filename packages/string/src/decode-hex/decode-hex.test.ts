import { describe, expect, it } from "vitest";
import { encodeHex } from "../encode-hex/encode-hex.js";
import { decodeHex } from "./decode-hex.js";

describe("decodeHex", () => {
    it("decodes hexadecimal text", () => {
        expect(decodeHex("6869")).toBe("hi");
        expect(decodeHex("41")).toBe("A");
        expect(decodeHex("6162")).toBe("ab");
        expect(decodeHex("")).toBe("");
        expect(decodeHex("4A")).toBe("J");
        expect(decodeHex(encodeHex("hello") as string)).toBe("hello");
        expect(decodeHex("efbbbf61")).toBe("\ufeffa");
    });

    it("returns undefined for text that is not hexadecimal UTF-8", () => {
        expect(decodeHex("abc")).toBeUndefined();
        expect(decodeHex("zz")).toBeUndefined();
        expect(decodeHex("ff")).toBeUndefined();
        expect(decodeHex("👨‍👩‍👧")).toBeUndefined();
        expect(decodeHex("\uD800")).toBeUndefined();
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(decodeHex("z".repeat(100_000))).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
