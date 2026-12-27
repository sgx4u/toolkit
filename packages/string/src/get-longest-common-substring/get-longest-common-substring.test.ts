import { describe, expect, it } from "vitest";
import { getLongestCommonSubstring } from "./get-longest-common-substring.js";

describe("getLongestCommonSubstring", () => {
    it("finds the first longest shared piece", () => {
        expect(getLongestCommonSubstring({ first: "abcd", second: "bc" })).toBe(
            "bc",
        );
        expect(
            getLongestCommonSubstring({ first: "abcXXXabd", second: "abdabc" }),
        ).toBe("abc");
        expect(getLongestCommonSubstring({ first: "abc", second: "xyz" })).toBe(
            "",
        );
        expect(
            getLongestCommonSubstring({ first: "abxcd", second: "cdxab" }),
        ).toBe("ab");
        expect(getLongestCommonSubstring({ first: "", second: "" })).toBe("");
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(getLongestCommonSubstring({ first: "", second: "bc" })).toBe("");
        expect(getLongestCommonSubstring({ first: "👨‍👩‍👧", second: "bc" })).toBe(
            "",
        );
        expect(
            getLongestCommonSubstring({ first: "e\u0301", second: "bc" }),
        ).toBe("");
        expect(
            getLongestCommonSubstring({ first: "a\r\nb", second: "\r\n" }),
        ).toBe("\r\n");
        expect(
            getLongestCommonSubstring({ first: "\uD800a", second: "a" }),
        ).toBe("a");
        expect(getLongestCommonSubstring({ first: "x👨‍👩‍👧y", second: "👨‍👩‍👧" })).toBe(
            "👨‍👩‍👧",
        );
    });

    it("returns undefined past the comparison bound", () => {
        const text = "a".repeat(4001);
        expect(
            getLongestCommonSubstring({ first: text, second: text }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "abcd", second: "bc" });
        expect(getLongestCommonSubstring(input)).toBe("bc");
        expect(input).toEqual({ first: "abcd", second: "bc" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        getLongestCommonSubstring({ first: text, second: text });
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
