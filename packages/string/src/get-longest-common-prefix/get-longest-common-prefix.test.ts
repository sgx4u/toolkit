import { describe, expect, it } from "vitest";
import { getLongestCommonPrefix } from "./get-longest-common-prefix.js";

describe("getLongestCommonPrefix", () => {
    it("finds the shared prefix", () => {
        expect(getLongestCommonPrefix(["flower", "flow"])).toBe("flow");
        expect(getLongestCommonPrefix(["👍a", "👍b"])).toBe("👍");
        expect(getLongestCommonPrefix(["a", "b"])).toBe("");
        expect(getLongestCommonPrefix([])).toBe("");
        expect(getLongestCommonPrefix(["alone"])).toBe("alone");
        expect(
            getLongestCommonPrefix({ texts: ["flower", "flow", "flight"] }),
        ).toBe("fl");
        expect(getLongestCommonPrefix(["e\u0301a", "e\u0301b"])).toBe(
            "e\u0301",
        );
        expect(getLongestCommonPrefix(["\r\na", "\r\nb"])).toBe("\r\n");
        expect(getLongestCommonPrefix(["\uD800a", "\uD800b"])).toBe("\uD800");
    });

    it.each([
        { input: ["", "flow"], expected: "" },
        { input: ["👨‍👩‍👧", "flow"], expected: "" },
        { input: ["e\u0301", "flow"], expected: "" },
        { input: ["مرحبا", "flow"], expected: "" },
        { input: ["你好", "flow"], expected: "" },
    ])("returns $expected for $input", ({ input, expected }) => {
        expect(getLongestCommonPrefix(input)).toBe(expected);
    });

    it("does not change a frozen list or arguments object", () => {
        const texts = Object.freeze(["flower", "flow"]);
        expect(getLongestCommonPrefix(texts)).toBe("flow");
        expect(texts).toEqual(["flower", "flow"]);
        const input = Object.freeze({ texts });
        expect(getLongestCommonPrefix(input)).toBe("flow");
        expect(input).toEqual({ texts: ["flower", "flow"] });
    });

    it("finishes a long scan quickly", () => {
        const shared = "a".repeat(100_000);
        const started = Date.now();
        expect(getLongestCommonPrefix([`${shared}b`, `${shared}c`])).toBe(
            shared,
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
