import { describe, expect, it } from "vitest";
import {
    decodePercent,
    decodeQueryText,
    encodePercent,
} from "./percent.util.js";

describe("percent helpers", () => {
    it("encodes a part and replaces half a surrogate pair", () => {
        expect(encodePercent("a b/c&d")).toBe("a%20b%2Fc%26d");
        expect(encodePercent("\uD800x")).toBe("%EF%BF%BDx");
        expect(encodePercent("😀")).toBe("%F0%9F%98%80");
    });

    it("decodes valid escapes and keeps broken ones", () => {
        expect(decodePercent("caf%C3%A9")).toBe("café");
        expect(decodePercent("100%")).toBe("100%");
        expect(decodePercent("%FF")).toBe("%FF");
        expect(decodeQueryText("a+b%26c%3D=1%")).toBe("a b&c==1%");
    });
});
