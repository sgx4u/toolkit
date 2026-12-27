import { describe, expect, it } from "vitest";
import { formatQueryString } from "./format-query-string.js";

describe("formatQueryString", () => {
    it("writes plain values and leaves out missing ones", () => {
        expect(
            formatQueryString({
                query: {
                    q: "a b&c=#",
                    n: 0,
                    ok: false,
                    empty: "",
                    a: null,
                    b: undefined,
                    c: [],
                },
            }),
        ).toBe("q=a%20b%26c%3D%23&n=0&ok=false&empty=");
    });

    it("writes lists in each format", () => {
        const query = { t: ["a", null, "b,c"] };

        expect(formatQueryString({ query })).toBe("t=a&t=b%2Cc");
        expect(formatQueryString({ query, arrayFormat: "bracket" })).toBe(
            "t%5B%5D=a&t%5B%5D=b%2Cc",
        );
        expect(formatQueryString({ query, arrayFormat: "comma" })).toBe(
            "t=a,b%2Cc",
        );
        expect(
            formatQueryString({ query: { t: [null] }, arrayFormat: "comma" }),
        ).toBe("");
    });

    it("writes nested values", () => {
        expect(
            decodeURIComponent(
                formatQueryString({
                    query: {
                        f: { s: "open", tag: ["a", "b"] },
                        items: [{ price: 1 }, { price: 2 }],
                        grid: [[1]],
                    },
                    nested: "bracket",
                }),
            ),
        ).toBe(
            "f[s]=open&f[tag]=a&f[tag]=b&items[0][price]=1&items[1][price]=2&grid[0]=1",
        );
    });

    it("sorts names when asked", () => {
        expect(
            formatQueryString({
                query: { b: { d: 1, c: 2 }, a: [2, 1] },
                nested: "bracket",
                sortKeys: true,
            }),
        ).toBe("a=2&a=1&b%5Bc%5D=2&b%5Bd%5D=1");
    });

    it("refuses a nested value without nested", () => {
        expect(() => formatQueryString({ query: { a: { b: 1 } } })).toThrow(
            "formatQueryString: query must be flat unless nested is set",
        );
        expect(() => formatQueryString({ query: { a: [[1]] } })).toThrow(
            RangeError,
        );
    });

    it("writes half a surrogate pair without throwing", () => {
        expect(formatQueryString({ query: { a: "\uD800" } })).toBe(
            "a=%EF%BF%BD",
        );
    });
});
