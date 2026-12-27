import { describe, expect, it } from "vitest";
import { isMimeType } from "./is-mime-type.js";

describe("isMimeType", () => {
    it("matches every documented example", () => {
        expect(isMimeType("text/plain")).toBe(true);
        expect(isMimeType("text")).toBe(false);
    });

    it("rejects parameters, spaces and extra slashes", () => {
        expect(isMimeType("text/plain; charset=utf-8")).toBe(false);
        expect(isMimeType("text /plain")).toBe(false);
        expect(isMimeType("text/")).toBe(false);
        expect(isMimeType("/plain")).toBe(false);
        expect(isMimeType("text/plain/x")).toBe(false);
        expect(isMimeType("application/vnd.api+json")).toBe(true);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isMimeType("")).toBe(false);
        expect(isMimeType("👨‍👩‍👧")).toBe(false);
        expect(isMimeType("e\u0301")).toBe(false);
        expect(isMimeType("مرحبا")).toBe(false);
        expect(isMimeType("你好")).toBe(false);
        expect(isMimeType("text/plain\r\n")).toBe(false);
        expect(isMimeType("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isMimeType(`text/${"a".repeat(100_000)}@`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
