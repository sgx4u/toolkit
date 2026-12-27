import { describe, expect, it } from "vitest";
import { capitalize } from "./capitalize.js";

describe("capitalize", () => {
    it("matches every example", () => {
        expect(capitalize("hello")).toBe("Hello");
        expect(capitalize("ÉCLAIR")).toBe("Éclair");
        expect(capitalize({ text: "hELLO", restToLowerCase: false })).toBe(
            "HELLO",
        );
        expect(capitalize({ text: "istanbul", locale: "tr" })).toBe("İstanbul");
    });

    it("changes the first grapheme and lower-cases the rest by default", () => {
        expect(capitalize("hELLO")).toBe("Hello");
        expect(capitalize({ text: "hello" })).toBe("Hello");
        expect(capitalize("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates intact", () => {
        expect(capitalize("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(capitalize("e\u0301")).toBe("E\u0301");
        expect(capitalize("a\r\nb")).toBe("A\r\nb");
        expect(capitalize("\uD800abc")).toBe("\uD800abc");
        expect(capitalize("مرحبا")).toBe("مرحبا");
        expect(capitalize("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(capitalize({ text: "istanbul", locale: "en_US" })).toBe(
            "Istanbul",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "hello",
            locale: "en",
            restToLowerCase: true,
        });

        expect(capitalize(input)).toBe("Hello");
        expect(input).toEqual({
            text: "hello",
            locale: "en",
            restToLowerCase: true,
        });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "A".repeat(100_000);
        const started = Date.now();
        expect(capitalize(hostile).startsWith("A")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["\uFB01le", "File"],
        ["\uFB02ight", "Flight"],
        ["\uFB03x", "Ffix"],
        ["ßa", "Ssa"],
        ["\u0587", "\u0535\u0582"],
        ["\u0149a", "\u02BCNa"],
        ["e\u0301a", "E\u0301a"],
    ])("writes one capital for %j", (text, expected) => {
        expect(capitalize(text)).toBe(expected);
        expect(capitalize({ text, restToLowerCase: false })).toBe(expected);
    });

    it("keeps the dot of a ligature in a Turkish text", () => {
        expect(capitalize({ text: "\uFB01le", locale: "tr" })).toBe("File");
    });
});
