import { describe, expect, it } from "vitest";
import { getPathSegments } from "./get-path-segments.js";

describe("getPathSegments", () => {
    it.each([
        ["https://a.com/b/c?d=1#e", ["b", "c"]],
        ["https://a.com//b//", ["b"]],
        ["/users/42", ["users", "42"]],
        ["users/42", ["users", "42"]],
        ["../a", ["a"]],
        ["a%2Fb/c%20d/100%", ["a/b", "c d", "100%"]],
        ["localhost:3000/a", ["a"]],
        ["[::1]:3000/a", ["a"]],
        ["//users/42", ["42"]],
        ["//cdn.com/a", ["a"]],
        ["?q=1", []],
        ["", []],
        ["git://host", []],
    ])("reads %j", (url, expected) => {
        expect(getPathSegments(url)).toEqual(expected);
    });

    it.each(["mailto:a@b.com", "data:text/plain,a", "http://["])(
        "gives undefined for %j",
        (url) => {
            expect(getPathSegments(url)).toBeUndefined();
        },
    );

    it("reads a host and port with spaces or line breaks around it", () => {
        expect(getPathSegments(" localhost:3000/a ")).toEqual(["a"]);
        expect(getPathSegments("local\nhost:3000/a")).toEqual(["a"]);
    });
});
