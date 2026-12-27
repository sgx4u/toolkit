import { describe, expect, it } from "vitest";
import { setQueryParameters } from "./set-query-parameters.js";

describe("setQueryParameters", () => {
    it.each([
        ["/a", { n: 1 }, "/a?n=1"],
        ["/a?", { n: 1 }, "/a?n=1"],
        ["?n=0#x?y", { n: 1 }, "?n=1#x?y"],
        ["#top", { n: 1 }, "?n=1#top"],
        ["", { n: "a b" }, "?n=a%20b"],
        ["example.com", { n: 1 }, "example.com?n=1"],
        [
            "https://A.com:443/x/../?q=a%20b&s=x+y&sig=%2f",
            { n: 1 },
            "https://A.com:443/x/../?q=a%20b&s=x+y&sig=%2f&n=1",
        ],
        ["?a=1&b=2&a=3", { a: "9" }, "?a=9&b=2"],
        ["?a=1&b=2&a=3", { a: ["7", "8"] }, "?a=7&a=8&b=2"],
        ["?a=1&&b=2", { a: null }, "?b=2"],
        ["?a=1", { a: [] }, ""],
        ["?a%20b=1", { "a b": 2 }, "?a%20b=2"],
        ["?a+b=1", { "a b": 2 }, "?a%20b=2"],
        ["?a=1", {}, "?a=1"],
    ])("edits %j with %j", (url, parameters, expected) => {
        expect(setQueryParameters({ url, parameters })).toBe(expected);
    });

    it("treats a[] as a with the bracket format", () => {
        expect(
            setQueryParameters({
                url: "?t[]=a&t%5B%5D=b&u=1",
                parameters: { t: ["c"] },
                arrayFormat: "bracket",
            }),
        ).toBe("?t%5B%5D=c&u=1");
        expect(
            setQueryParameters({
                url: "?t[]=a",
                parameters: { t: "c" },
            }),
        ).toBe("?t[]=a&t=c");
    });

    it("writes a comma list", () => {
        expect(
            setQueryParameters({
                url: "/a?id=1",
                parameters: { id: [2, 3] },
                arrayFormat: "comma",
            }),
        ).toBe("/a?id=2,3");
    });

    it("treats a[] as its own name without the bracket format", () => {
        expect(
            setQueryParameters({ url: "/x?a[]=1", parameters: { a: 2 } }),
        ).toBe("/x?a[]=1&a=2");
    });
});
