import { describe, expect, it } from "vitest";
import { toNoCase } from "./to-no-case.js";

describe("toNoCase", () => {
    it("matches every example", () => {
        expect(toNoCase("fooBar")).toBe("foo bar");
        expect(toNoCase("XMLHttpRequest")).toBe("xml http request");
        expect(toNoCase({ text: "hello world", locale: "en" })).toBe(
            "hello world",
        );
    });

    it("lower-cases and spaces the words", () => {
        expect(toNoCase("")).toBe("");
        expect(toNoCase({ text: "fooBar" })).toBe("foo bar");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toNoCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toNoCase("e\u0301")).toBe("e\u0301");
        expect(toNoCase("foo\r\nbar")).toBe("foo bar");
        expect(toNoCase("\uD800a")).toBe("\uD800 a");
        expect(toNoCase("مرحبا")).toBe("مرحبا");
        expect(toNoCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toNoCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "fooBar" });

        expect(toNoCase(input)).toBe("foo bar");
        expect(input).toEqual({ text: "fooBar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toNoCase(hostile).startsWith("a a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
