import { describe, expect, it } from "vitest";
import { isHttpToken } from "./http-token.util.js";

describe("isHttpToken", () => {
    it("accepts the token alphabet and rejects empty text", () => {
        expect(isHttpToken("text")).toBe(true);
        expect(isHttpToken("plain")).toBe(true);
        expect(isHttpToken("")).toBe(false);
        expect(isHttpToken("a b")).toBe(false);
        expect(isHttpToken("a/b")).toBe(false);
    });
});
