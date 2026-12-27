import { describe, expect, expectTypeOf, it } from "vitest";
import { matchPathPattern } from "./match-path-pattern.js";

describe("matchPathPattern", () => {
    it.each([
        ["/users/:id", "/users/42", { id: "42" }],
        ["/users/:id", "/users/42/?a=1#b", { id: "42" }],
        ["/users/:id", "users/a%20b", { id: "a b" }],
        ["/users/:id", "https://a.com/users/42", { id: "42" }],
        ["/users/:id", "/users/a%2Fb", { id: "a/b" }],
        ["/users/:id", "/users/1/../2", { id: "2" }],
        ["/", "/", {}],
        ["/café", "/caf%C3%A9", {}],
        ["/a/:b?", "/a", {}],
        ["/:a?/x", "/x", {}],
        ["/:a?/x", "/x/x", { a: "x" }],
        ["/:a?/:b?/c", "/1/c", { a: "1" }],
        ["/files/*", "/files", { "*": "" }],
        ["/files/*", "/files/a/b", { "*": "a/b" }],
        ["*", "/a", { "*": "a" }],
    ])("matches %s with %s", (pattern, path, expected) => {
        expect(matchPathPattern({ pattern, path })).toEqual(expected);
    });

    it.each([
        ["/users/:id", "/users"],
        ["/users/:id", "/users/1/2"],
        ["/users/:id", "//users/42"],
        ["/users/:id", "/users/.."],
        ["/Users", "/users"],
        ["/:a?/x", "/y"],
        ["/a", "mailto:a@b.com"],
        ["/a", "http://["],
    ])("does not match %s with %s", (pattern, path) => {
        expect(matchPathPattern({ pattern, path })).toBeUndefined();
    });

    it("types the parameters from the pattern", () => {
        expectTypeOf(
            matchPathPattern({ pattern: "/u/:id/:tab?/*", path: "/u/1" }),
        ).toEqualTypeOf<
            { id: string; tab?: string; "*": string } | undefined
        >();
    });

    it("stays fast with many optional segments", () => {
        const pattern = Array.from(
            { length: 40 },
            (_, index) => `:p${index}?`,
        ).join("/");

        expect(
            matchPathPattern({ pattern, path: "a/".repeat(41) }),
        ).toBeUndefined();
    });

    it("refuses a bad pattern", () => {
        expect(() => matchPathPattern({ pattern: "/*/a", path: "/a" })).toThrow(
            "matchPathPattern: pattern must be",
        );
    });
});
