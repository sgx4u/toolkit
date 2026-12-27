import { describe, expect, it } from "vitest";
import { buildUrl } from "./build-url.js";

describe("buildUrl", () => {
    it("joins the parts", () => {
        expect(
            buildUrl({
                base: "https://a.com/api?k=1",
                path: "users/:id/*",
                pathParameters: { id: 7, "*": "a b/c" },
                query: { q: "x&y", t: [1, 2] },
                arrayFormat: "comma",
                hash: "#top",
            }),
        ).toBe("https://a.com/api/users/7/a%20b/c?k=1&q=x%26y&t=1,2#top");
    });

    it("keeps the path as written without parameters", () => {
        expect(buildUrl({ base: "/a", path: "b:c/:d" })).toBe("/a/b:c/:d");
        expect(buildUrl({})).toBe("");
        expect(buildUrl({ query: { a: 1 } })).toBe("?a=1");
    });

    it("replaces or removes the fragment", () => {
        expect(buildUrl({ base: "/a#old" })).toBe("/a#old");
        expect(buildUrl({ base: "/a#old", hash: "new" })).toBe("/a#new");
        expect(buildUrl({ base: "/a#old", hash: "" })).toBe("/a");
    });

    it("writes a nested query", () => {
        expect(
            buildUrl({
                path: "/a",
                query: { f: { s: 1 } },
                nested: "bracket",
            }),
        ).toBe("/a?f%5Bs%5D=1");
    });

    it("refuses a missing path parameter", () => {
        expect(() =>
            buildUrl({ path: "/users/:id", pathParameters: {} }),
        ).toThrow(RangeError);
    });
});
