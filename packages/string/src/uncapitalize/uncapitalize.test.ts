import { describe, expect, it } from "vitest";
import { uncapitalize } from "./uncapitalize.js";

describe("uncapitalize", () => {
    it("matches every example", () => {
        expect(uncapitalize("Hello")).toBe("hello");
        expect(uncapitalize("ABC")).toBe("aBC");
        expect(uncapitalize({ text: "I", locale: "tr" })).toBe("ı");
    });

    it("lower-cases only the first grapheme", () => {
        expect(uncapitalize({ text: "Hello" })).toBe("hello");
        expect(uncapitalize("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates intact", () => {
        expect(uncapitalize("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(uncapitalize("E\u0301")).toBe("e\u0301");
        expect(uncapitalize("A\r\nB")).toBe("a\r\nB");
        expect(uncapitalize("\uD800ABC")).toBe("\uD800ABC");
        expect(uncapitalize("مرحبا")).toBe("مرحبا");
        expect(uncapitalize("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(uncapitalize({ text: "Istanbul", locale: "en_US" })).toBe(
            "istanbul",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello", locale: "en" });

        expect(uncapitalize(input)).toBe("hello");
        expect(input).toEqual({ text: "Hello", locale: "en" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "A".repeat(100_000);
        const started = Date.now();
        expect(uncapitalize(hostile).startsWith("a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
