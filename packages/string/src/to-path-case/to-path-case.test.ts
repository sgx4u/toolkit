import { describe, expect, it } from "vitest";
import { toPathCase } from "./to-path-case.js";

describe("toPathCase", () => {
    it("matches every example", () => {
        expect(toPathCase("foo bar")).toBe("foo/bar");
        expect(toPathCase("fooBar")).toBe("foo/bar");
        expect(toPathCase("XMLHttpRequest")).toBe("xml/http/request");
    });

    it("honors merged digits", () => {
        expect(toPathCase("userID")).toBe("user/id");
        expect(
            toPathCase({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toBe("v1/2");
        expect(toPathCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toPathCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toPathCase("e\u0301")).toBe("e\u0301");
        expect(toPathCase("foo\r\nbar")).toBe("foo/bar");
        expect(toPathCase("\uD800a")).toBe("\uD800/a");
        expect(toPathCase("مرحبا")).toBe("مرحبا");
        expect(toPathCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toPathCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toPathCase(input)).toBe("foo/bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toPathCase(hostile).startsWith("a/a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
