import { describe, expect, it } from "vitest";
import { toDotCase } from "./to-dot-case.js";

describe("toDotCase", () => {
    it("matches every example", () => {
        expect(toDotCase("foo bar")).toBe("foo.bar");
        expect(toDotCase("fooBar")).toBe("foo.bar");
        expect(toDotCase("XMLHttpRequest")).toBe("xml.http.request");
    });

    it("honors merged digits", () => {
        expect(toDotCase("userID")).toBe("user.id");
        expect(
            toDotCase({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toBe("v1.2");
        expect(toDotCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toDotCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toDotCase("e\u0301")).toBe("e\u0301");
        expect(toDotCase("foo\r\nbar")).toBe("foo.bar");
        expect(toDotCase("\uD800a")).toBe("\uD800.a");
        expect(toDotCase("مرحبا")).toBe("مرحبا");
        expect(toDotCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toDotCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toDotCase(input)).toBe("foo.bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toDotCase(hostile).startsWith("a.a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
