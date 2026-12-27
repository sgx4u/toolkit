import { describe, expect, it } from "vitest";
import { toSentenceCase } from "./to-sentence-case.js";

describe("toSentenceCase", () => {
    it("matches every example", () => {
        expect(toSentenceCase("fooBar")).toBe("Foo bar");
        expect(toSentenceCase("don't stop")).toBe("Don't stop");
        expect(toSentenceCase({ text: "hello world", locale: "en" })).toBe(
            "Hello world",
        );
    });

    it("capitalizes only the first grapheme", () => {
        expect(toSentenceCase("")).toBe("");
        expect(toSentenceCase({ text: "FOO BAR" })).toBe("Foo bar");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toSentenceCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toSentenceCase("e\u0301")).toBe("E\u0301");
        expect(toSentenceCase("foo\r\nbar")).toBe("Foo bar");
        expect(toSentenceCase("\uD800a")).toBe("\uD800 a");
        expect(toSentenceCase("مرحبا")).toBe("مرحبا");
        expect(toSentenceCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toSentenceCase({ text: "istanbul", locale: "en_US" })).toBe(
            "Istanbul",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toSentenceCase(input)).toBe("Foo bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toSentenceCase(hostile).startsWith("A a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps digits beside their letters", () => {
        expect(toSentenceCase("THE 2nd CHAPTER")).toBe("The 2nd chapter");
    });

    it("writes one capital for a ligature", () => {
        expect(toSentenceCase("\uFB01nal call")).toBe("Final call");
    });
});
