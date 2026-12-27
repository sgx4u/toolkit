import { describe, expect, it } from "vitest";
import { getLongestCommonSuffix } from "./get-longest-common-suffix.js";

describe("getLongestCommonSuffix", () => {
    it("finds the shared suffix", () => {
        expect(getLongestCommonSuffix(["testing", "running"])).toBe("ing");
        expect(getLongestCommonSuffix(["a👍", "b👍"])).toBe("👍");
        expect(getLongestCommonSuffix(["a", "b"])).toBe("");
        expect(getLongestCommonSuffix([])).toBe("");
        expect(getLongestCommonSuffix(["alone"])).toBe("alone");
        expect(getLongestCommonSuffix({ texts: ["testing", "running"] })).toBe(
            "ing",
        );
        expect(getLongestCommonSuffix(["ae\u0301", "be\u0301"])).toBe(
            "e\u0301",
        );
        expect(getLongestCommonSuffix(["a\r\n", "b\r\n"])).toBe("\r\n");
        expect(getLongestCommonSuffix(["a\uD800", "b\uD800"])).toBe("\uD800");
    });

    it.each([
        { input: ["", "running"], expected: "" },
        { input: ["👨‍👩‍👧", "running"], expected: "" },
        { input: ["e\u0301", "running"], expected: "" },
        { input: ["مرحبا", "running"], expected: "" },
        { input: ["你好", "running"], expected: "" },
    ])("returns $expected for $input", ({ input, expected }) => {
        expect(getLongestCommonSuffix(input)).toBe(expected);
    });

    it("does not change a frozen list or arguments object", () => {
        const texts = Object.freeze(["testing", "running"]);
        expect(getLongestCommonSuffix(texts)).toBe("ing");
        expect(texts).toEqual(["testing", "running"]);
        const input = Object.freeze({ texts });
        expect(getLongestCommonSuffix(input)).toBe("ing");
    });

    it("finishes a long scan quickly", () => {
        const shared = "a".repeat(100_000);
        const started = Date.now();
        expect(getLongestCommonSuffix([`b${shared}`, `c${shared}`])).toBe(
            shared,
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
