import { describe, expect, it } from "vitest";
import { toTrainCase } from "./to-train-case.js";

describe("toTrainCase", () => {
    it("matches every example", () => {
        expect(toTrainCase("foo bar")).toBe("Foo-Bar");
        expect(toTrainCase("XMLHttpRequest")).toBe("Xml-Http-Request");
        expect(
            toTrainCase({ text: "userID", keepConsecutiveUppercase: true }),
        ).toBe("User-ID");
    });

    it("honors merged digits and a locale", () => {
        expect(toTrainCase("fooBar")).toBe("Foo-Bar");
        expect(toTrainCase("userID")).toBe("User-Id");
        expect(
            toTrainCase({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toBe("V1-2");
        expect(
            toTrainCase({
                text: "V1.2",
                mergeAmbiguousCharacters: true,
                keepConsecutiveUppercase: true,
            }),
        ).toBe("V1-2");
        expect(toTrainCase({ text: "hello world", locale: "en" })).toBe(
            "Hello-World",
        );
        expect(toTrainCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toTrainCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toTrainCase("e\u0301")).toBe("E\u0301");
        expect(toTrainCase("foo\r\nbar")).toBe("Foo-Bar");
        expect(toTrainCase("\uD800a")).toBe("\uD800-A");
        expect(toTrainCase("مرحبا")).toBe("مرحبا");
        expect(toTrainCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toTrainCase({ text: "i", locale: "en_US" })).toBe("I");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toTrainCase(input)).toBe("Foo-Bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toTrainCase(hostile).startsWith("A-A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
