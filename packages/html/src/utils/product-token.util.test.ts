import { describe, expect, it } from "vitest";
import {
    assertUserAgentToken,
    isUserAgentToken,
} from "./product-token.util.js";

describe("isUserAgentToken", () => {
    it("accepts * and tokens", () => {
        for (const text of ["*", "Googlebot", "Foo_Bar-1.0"]) {
            expect(isUserAgentToken(text)).toBe(true);
        }
        for (const text of ["", "**", "a b", "a/1", "a\n"]) {
            expect(isUserAgentToken(text)).toBe(false);
        }
    });
});

describe("assertUserAgentToken", () => {
    it("names the function", () => {
        expect(() => assertUserAgentToken("f", "a b")).toThrow(
            'f: userAgent must be "*" or a product token such as "Googlebot", received "a b"',
        );
    });
});
