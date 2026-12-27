import { describe, expect, it } from "vitest";
import { toCapitalCase } from "./to-capital-case.js";

describe("toCapitalCase", () => {
    it("matches every example", () => {
        expect(toCapitalCase("fooBar")).toBe("Foo Bar");
        expect(toCapitalCase("don't stop")).toBe("Don't Stop");
        expect(toCapitalCase({ text: "hello world", locale: "en" })).toBe(
            "Hello World",
        );
    });

    it("capitalizes each word", () => {
        expect(toCapitalCase("")).toBe("");
        expect(toCapitalCase({ text: "fooBar" })).toBe("Foo Bar");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toCapitalCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toCapitalCase("e\u0301")).toBe("E\u0301");
        expect(toCapitalCase("foo\r\nbar")).toBe("Foo Bar");
        expect(toCapitalCase("\uD800a")).toBe("\uD800 A");
        expect(toCapitalCase("مرحبا")).toBe("مرحبا");
        expect(toCapitalCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toCapitalCase({ text: "istanbul", locale: "en_US" })).toBe(
            "Istanbul",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar", locale: "en" });

        expect(toCapitalCase(input)).toBe("Foo Bar");
        expect(input).toEqual({ text: "foo bar", locale: "en" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toCapitalCase(hostile).startsWith("A A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("leaves a digit beside its letters", () => {
        expect(toCapitalCase("2nd place")).toBe("2nd Place");
    });
});

describe("toCapitalCase with keepCapitals", () => {
    it("keeps words that have inner capitals", () => {
        expect(
            toCapitalCase({
                text: "new iPhone-X from NASA",
                keepCapitals: true,
            }),
        ).toBe("New iPhone X From NASA");
    });
});
