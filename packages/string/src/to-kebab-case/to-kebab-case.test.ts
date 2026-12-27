import { describe, expect, it } from "vitest";
import { toKebabCase } from "./to-kebab-case.js";

describe("toKebabCase", () => {
    it("matches every example", () => {
        expect(toKebabCase("foo bar")).toBe("foo-bar");
        expect(toKebabCase("XMLHttpRequest")).toBe("xml-http-request");
        expect(toKebabCase("v1.2")).toBe("v-1-2");
    });

    it("separates words with hyphens", () => {
        expect(toKebabCase("")).toBe("");
        expect(
            toKebabCase({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toBe("v1-2");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toKebabCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toKebabCase("e\u0301")).toBe("e\u0301");
        expect(toKebabCase("foo\r\nbar")).toBe("foo-bar");
        expect(toKebabCase("\uD800a")).toBe("\uD800-a");
        expect(toKebabCase("مرحبا")).toBe("مرحبا");
        expect(toKebabCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toKebabCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toKebabCase(input)).toBe("foo-bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a_".repeat(50_000);
        const started = Date.now();
        expect(toKebabCase(hostile).startsWith("a-a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
