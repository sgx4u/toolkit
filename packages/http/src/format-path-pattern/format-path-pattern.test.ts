import { describe, expect, it } from "vitest";
import { matchPathPattern } from "../match-path-pattern/match-path-pattern.js";
import { formatPathPattern } from "./format-path-pattern.js";

describe("formatPathPattern", () => {
    it.each([
        ["/users/:id", { id: 42 }, "/users/42"],
        ["users/:id/", { id: "a/b?c#" }, "users/a%2Fb%3Fc%23/"],
        ["/:lang?/docs", {}, "/docs"],
        ["/:lang?", { lang: null }, "/"],
        ["/", {}, "/"],
        ["/f/*", {}, "/f"],
        ["/f/*", { "*": "" }, "/f"],
        ["/f/*", { "*": "//a//b/" }, "/f/a/b"],
        ["*", { "*": "\\\\evil" }, "%5C%5Cevil"],
        ["/a", { extra: 1 }, "/a"],
    ])("fills %s with %j", (pattern, parameters, expected) => {
        expect(formatPathPattern({ pattern, parameters })).toBe(expected);
    });

    it("reads back what it writes", () => {
        const pattern = "/users/:id/*";
        const parameters = { id: "a b/é", "*": "x/y z" };

        expect(
            matchPathPattern({
                pattern,
                path: formatPathPattern({ pattern, parameters }),
            }),
        ).toEqual(parameters);
    });

    it.each([
        ["/:id", {}],
        ["/:id", { id: "" }],
        ["/:id", { id: "." }],
        ["/:id", { id: ".." }],
        ["/:id", { id: Number.NaN }],
        ["/f/*", { "*": "a/../b" }],
        ["/:constructor", {}],
        ["/:a.b", { a: 1 }],
    ])("refuses %s with %j", (pattern, parameters) => {
        expect(() => formatPathPattern({ pattern, parameters })).toThrow(
            /^formatPathPattern: /,
        );
    });
});
