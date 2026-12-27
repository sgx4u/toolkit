import { describe, expect, it } from "vitest";
import { escapeSqlLike } from "./escape-sql-like.js";

describe("escapeSqlLike", () => {
    it("escapes wildcards, brackets and the escape character", () => {
        expect(escapeSqlLike("100%")).toBe("100\\%");
        expect(escapeSqlLike("a_b")).toBe("a\\_b");
        expect(escapeSqlLike("a[b]")).toBe("a\\[b]");
        expect(escapeSqlLike("a\\b")).toBe("a\\\\b");
        expect(escapeSqlLike({ text: "a_b", escapeCharacter: "!" })).toBe(
            "a!_b",
        );
    });

    it("falls back to a backslash when the escape is not one character", () => {
        expect(escapeSqlLike({ text: "100%", escapeCharacter: "" })).toBe(
            "100\\%",
        );
        expect(escapeSqlLike({ text: "100%", escapeCharacter: "!!" })).toBe(
            "100\\%",
        );
    });
});
