import { describe, expect, it } from "vitest";
import { isSingular } from "./is-singular.js";

describe("isSingular", () => {
    it("detects singulars", () => {
        expect(isSingular("cat")).toBe(true);
        expect(isSingular("cats")).toBe(false);
        expect(isSingular("sheep")).toBe(true);
        expect(isSingular("")).toBe(false);
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(isSingular("👨‍👩‍👧")).toBe(true);
        expect(isSingular("e\u0301")).toBe(true);
        expect(isSingular("مرحبا")).toBe(true);
        expect(isSingular("你好")).toBe(true);
        expect(isSingular("a\r\nb")).toBe(true);
        expect(isSingular("\uD800")).toBe(true);
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(isSingular(text)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("isSingular and a possessive", () => {
    it.each(["child's", "boys'"])("reads %s as singular", (text) => {
        expect(isSingular(text)).toBe(true);
    });
});

describe("isSingular and text with no word", () => {
    it.each(["", "   ", "..."])("is false for %j", (text) => {
        expect(isSingular(text)).toBe(false);
    });
});
