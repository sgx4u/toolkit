import { describe, expect, it } from "vitest";
import { isHexadecimal } from "./is-hexadecimal.js";

describe("isHexadecimal", () => {
    it("accepts hexadecimal digits in either case", () => {
        expect(isHexadecimal("deadBEEF")).toBe(true);
        expect(isHexadecimal("0123456789abcdef")).toBe(true);
        expect(isHexadecimal("a")).toBe(true);
    });

    it("accepts empty text", () => {
        expect(isHexadecimal("")).toBe(true);
    });

    it("rejects a prefix and other characters", () => {
        expect(isHexadecimal("0x1")).toBe(false);
        expect(isHexadecimal("xyz")).toBe(false);
        expect(isHexadecimal("dead beef")).toBe(false);
        expect(isHexadecimal("\uFF11")).toBe(false);
    });
});
