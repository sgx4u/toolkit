import { describe, expect, it } from "vitest";
import { toConstantCase } from "./to-constant-case.js";

describe("toConstantCase", () => {
    it("matches every example", () => {
        expect(toConstantCase("foo bar")).toBe("FOO_BAR");
        expect(toConstantCase("fooBar")).toBe("FOO_BAR");
        expect(toConstantCase("XMLHttpRequest")).toBe("XML_HTTP_REQUEST");
        expect(
            toConstantCase({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toBe("V1_2");
    });

    it("upper-cases every word", () => {
        expect(toConstantCase("userID")).toBe("USER_ID");
        expect(toConstantCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toConstantCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toConstantCase("e\u0301")).toBe("E\u0301");
        expect(toConstantCase("foo\r\nbar")).toBe("FOO_BAR");
        expect(toConstantCase("\uD800a")).toBe("\uD800_A");
        expect(toConstantCase("مرحبا")).toBe("مرحبا");
        expect(toConstantCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toConstantCase({ text: "i", locale: "en_US" })).toBe("I");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toConstantCase(input)).toBe("FOO_BAR");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toConstantCase(hostile).startsWith("A_A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
