import { describe, expect, it } from "vitest";
import { toSnakeCase } from "./to-snake-case.js";

describe("toSnakeCase", () => {
    it("matches every example", () => {
        expect(toSnakeCase("foo bar")).toBe("foo_bar");
        expect(toSnakeCase("v1.2")).toBe("v_1_2");
        expect(toSnakeCase("don't stop")).toBe("dont_stop");
        expect(
            toSnakeCase({ text: "v1.2", mergeAmbiguousCharacters: true }),
        ).toBe("v1_2");
    });

    it("separates words, digits and symbols", () => {
        expect(toSnakeCase("version2Beta")).toBe("version_2_beta");
        expect(toSnakeCase("'quoted' text")).toBe("quoted_text");
        expect(toSnakeCase("a+b")).toBe("a_b");
        expect(toSnakeCase("")).toBe("");
        expect(toSnakeCase("XMLHttpRequest")).toBe("xml_http_request");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(toSnakeCase("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(toSnakeCase("e\u0301")).toBe("e\u0301");
        expect(toSnakeCase("foo\r\nbar")).toBe("foo_bar");
        expect(toSnakeCase("\uD800a")).toBe("\uD800_a");
        expect(toSnakeCase("مرحبا")).toBe("مرحبا");
        expect(toSnakeCase("你好")).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(toSnakeCase({ text: "I", locale: "en_US" })).toBe("i");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "foo bar" });

        expect(toSnakeCase(input)).toBe("foo_bar");
        expect(input).toEqual({ text: "foo bar" });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(toSnakeCase(hostile).startsWith("a_a")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("toSnakeCase plural acronyms", () => {
    it.each([
        ["userIDs", "user_ids"],
        ["APIs", "apis"],
        ["getURLsNow", "get_urls_now"],
    ])("converts %s", (text, expected) => {
        expect(toSnakeCase(text)).toBe(expected);
    });
});
