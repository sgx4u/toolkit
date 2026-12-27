import { describe, expect, it } from "vitest";
import { getLongestCommonSubsequence } from "./get-longest-common-subsequence.js";

describe("getLongestCommonSubsequence", () => {
    it("keeps a non-contiguous match", () => {
        expect(
            getLongestCommonSubsequence({ first: "abc", second: "ac" }),
        ).toBe("ac");
        expect(getLongestCommonSubsequence({ first: "", second: "" })).toBe("");
        expect(getLongestCommonSubsequence({ first: "a", second: "xa" })).toBe(
            "a",
        );
        expect(getLongestCommonSubsequence({ first: "xa", second: "a" })).toBe(
            "a",
        );
        expect(
            getLongestCommonSubsequence({
                first: "AGGTAB",
                second: "GXTXAYB",
            }),
        ).toBe("GTAB");
        expect(getLongestCommonSubsequence({ first: "", second: "a" })).toBe(
            "",
        );
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(getLongestCommonSubsequence({ first: "", second: "ace" })).toBe(
            "",
        );
        expect(
            getLongestCommonSubsequence({ first: "👨‍👩‍👧", second: "ace" }),
        ).toBe("");
        expect(
            getLongestCommonSubsequence({ first: "e\u0301", second: "ace" }),
        ).toBe("");
        expect(
            getLongestCommonSubsequence({ first: "a\r\nb", second: "ab" }),
        ).toBe("ab");
        expect(
            getLongestCommonSubsequence({
                first: "\uD800a",
                second: "a",
            }),
        ).toBe("a");
        expect(
            getLongestCommonSubsequence({
                first: "e\u0301a",
                second: "e\u0301",
                unit: "codePoint",
            }),
        ).toBe("e\u0301");
    });

    it("returns undefined past the comparison bound", () => {
        const text = "a".repeat(4001);
        expect(
            getLongestCommonSubsequence({ first: text, second: text }),
        ).toBeUndefined();
    });

    it("returns at once when one text is empty and the other huge", () => {
        const text = "a".repeat(16_000_000);
        const started = Date.now();
        expect(
            getLongestCommonSubsequence({
                first: text,
                second: "",
                unit: "codeUnit",
            }),
        ).toBe("");
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "abc", second: "ac" });
        expect(getLongestCommonSubsequence(input)).toBe("ac");
        expect(input).toEqual({ first: "abc", second: "ac" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        getLongestCommonSubsequence({ first: text, second: text });
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("getLongestCommonSubsequence ties", () => {
    it("keeps the match that appears first in first", () => {
        expect(getLongestCommonSubsequence({ first: "ab", second: "ba" })).toBe(
            "a",
        );
        expect(
            getLongestCommonSubsequence({ first: "abcd", second: "cdab" }),
        ).toBe("ab");
    });

    it("skips units of either text", () => {
        expect(
            getLongestCommonSubsequence({ first: "xaybz", second: "ab" }),
        ).toBe("ab");
        expect(
            getLongestCommonSubsequence({ first: "ab", second: "xaybz" }),
        ).toBe("ab");
        expect(
            getLongestCommonSubsequence({ first: "aggtab", second: "gxtxayb" }),
        ).toBe("gtab");
    });
});
