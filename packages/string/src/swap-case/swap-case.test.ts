import { describe, expect, it } from "vitest";
import { swapCase } from "./swap-case.js";

describe("swapCase", () => {
    it("matches every example", () => {
        expect(swapCase("Hello")).toBe("hELLO");
        expect(swapCase("123")).toBe("123");
        expect(swapCase({ text: "Istanbul", locale: "tr" })).toBe("ıSTANBUL");
    });

    it("flips cased letters and leaves the rest", () => {
        expect(swapCase({ text: "Hello" })).toBe("hELLO");
        expect(swapCase("")).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates intact", () => {
        expect(swapCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(swapCase("e\u0301")).toBe("E\u0301");
        expect(swapCase("A\r\nb")).toBe("a\r\nB");
        expect(swapCase("\uD800Ab")).toBe("\uD800aB");
        expect(swapCase("مرحبا")).toBe("مرحبا");
        expect(swapCase("你好")).toBe("你好");
    });

    it("keeps a title-case letter, which is neither upper nor lower case", () => {
        expect(swapCase("\u01C5a")).toBe("\u01C5A");
    });

    it("ignores a malformed locale", () => {
        expect(swapCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello", locale: "en" });

        expect(swapCase(input)).toBe("hELLO");
        expect(input).toEqual({ text: "Hello", locale: "en" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "aA".repeat(50_000);
        const started = Date.now();
        expect(swapCase(hostile).startsWith("Aa")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
