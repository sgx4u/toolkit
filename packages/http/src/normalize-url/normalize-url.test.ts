import { describe, expect, it } from "vitest";
import { normalizeUrl } from "./normalize-url.js";

describe("normalizeUrl", () => {
    it.each([
        ["HTTP://Example.COM:80", "http://example.com/"],
        [
            " https://a.com/%7euser/%2f?b=%c3%a9 ",
            "https://a.com/~user/%2F?b=%C3%A9",
        ],
        ["https://a.com/a/%2E%2E/b?", "https://a.com/b"],
        ["https://a.com/?b=1&a=2&b=0&&c#", "https://a.com/?a=2&b=1&b=0&c"],
        ["https://a.com/?q=a+b%20c", "https://a.com/?q=a+b%20c"],
        ["https://u:p@a.com/x", "https://u:p@a.com/x"],
        ["/%%41b?q=100%", "/%25Ab?q=100%25"],
        ["mailto:A@b.com", "mailto:A@b.com"],
        ["file:///a/../b", "file:///b"],
        ["file:///%7ea?b=1&a=2", "file:///~a?a=2&b=1"],
        ["/a/./b/../c d", "/a/c%20d"],
        ["/..//evil.com", "/.//evil.com"],
        ["a/./b/../c", "a/c"],
        ["../../a/b/..", "../../a/"],
        ["a/..", "./"],
        ["a/..//evil.com", ".//evil.com"],
        ["./a:b", "./a:b"],
        ["?b=2&a=1", "?a=1&b=2"],
        ["#top", "#top"],
        ["", ""],
        ["LOCALHOST:3000/a/../b", "localhost:3000/b"],
        ["example.com:443", "example.com:443/"],
        ["//CDN.com:80/x", "//cdn.com:80/x"],
        ["[::1]:3000/a/../b", "[::1]:3000/b"],
        ["\\\\CDN.com\\x", "//cdn.com/x"],
        ["//u@a.com", "//u@a.com/"],
        ["http://%7ea:%41%2f%zz@a.com/", "http://~a:A%2F%25zz@a.com/"],
        ["//%7ea:%2f@a.com/", "//~a:%2F@a.com/"],
    ])("normalizes %j", (url, expected) => {
        expect(normalizeUrl(url)).toBe(expected);
        expect(normalizeUrl(expected)).toBe(expected);
    });

    it.each(["http://[", "//[", "https://a b"])("rejects %j", (url) => {
        expect(normalizeUrl(url)).toBeUndefined();
    });

    it("follows the options", () => {
        const url = "https://www.a.com/x//?a=1#h";

        expect(
            normalizeUrl({
                url,
                removeHash: true,
                removeWww: true,
                trailingSlash: "remove",
            }),
        ).toBe("https://a.com/x?a=1");
        expect(normalizeUrl({ url: "https://www.com", removeWww: true })).toBe(
            "https://www.com/",
        );
        expect(normalizeUrl({ url: "/a", trailingSlash: "add" })).toBe("/a/");
        expect(normalizeUrl({ url: "a?x", trailingSlash: "add" })).toBe("a/?x");
        expect(normalizeUrl({ url: "a/..", trailingSlash: "add" })).toBe("./");
        expect(normalizeUrl({ url: "/", trailingSlash: "remove" })).toBe("/");
        expect(
            normalizeUrl({ url: "https://a.com/", trailingSlash: "remove" }),
        ).toBe("https://a.com/");
        expect(normalizeUrl({ url: "./", trailingSlash: "remove" })).toBe("./");
        expect(normalizeUrl({ url: "//www.a.co", removeWww: true })).toBe(
            "//a.co/",
        );
    });

    it.each([
        "https://a.com/??a=1",
        "https://a.com/##x",
        "/a??a=1",
        "/a##x",
        "//a.com/??a=1##x",
    ])("keeps a second ? or # of %s", (url) => {
        expect(normalizeUrl(url)).toBe(url);
    });

    it.each([
        ["redis://LocalHost:6379/0", "redis://localhost:6379/0"],
        [
            "postgres://User@DB.Example.COM:5432/App",
            "postgres://User@db.example.com:5432/App",
        ],
        ["ssh://git@GitHub.com/A", "ssh://git@github.com/A"],
        ["git://B%c3%9c.de/a", "git://b%C3%9C.de/a"],
        ["myapp:/Path", "myapp:/Path"],
    ])("lower-cases the host of %s", (url, expected) => {
        expect(normalizeUrl(url)).toBe(expected);
    });

    it("removes www of a host of any scheme in any case", () => {
        expect(
            normalizeUrl({ url: "git://WWW.Example.com/a", removeWww: true }),
        ).toBe("git://example.com/a");
    });

    it.each([
        ["https://a.com/x|y?k=|", "https://a.com/x%7Cy?k=|"],
        ["//a.com/x|y", "//a.com/x%7Cy"],
        ["/x|y", "/x%7Cy"],
        ["x|y/z", "x%7Cy/z"],
    ])("writes | in the path of %s as a browser does", (url, expected) => {
        expect(normalizeUrl(url)).toBe(expected);
    });

    it.each([
        ["/a ?x=1", "/a%20?x=1"],
        ["a #top", "a%20#top"],
        ["//a.com/a ?x=1", "//a.com/a%20?x=1"],
        ["localhost:3000/a ?x=1", "localhost:3000/a%20?x=1"],
        ["https://a.com/a ?x=1", "https://a.com/a%20?x=1"],
    ])("keeps a space before the query or fragment of %j", (url, expected) => {
        expect(normalizeUrl(url)).toBe(expected);
    });

    it("leaves a URL without a host alone when it removes www", () => {
        expect(normalizeUrl({ url: "redis:/a", removeWww: true })).toBe(
            "redis:/a",
        );
    });
});
