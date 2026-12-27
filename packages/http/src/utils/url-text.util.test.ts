import { describe, expect, it } from "vitest";
import {
    cleanUrlText,
    isHostWithPort,
    readUrl,
    removeWwwPrefix,
    splitUrl,
    trimSlashes,
    writeUrlParts,
} from "./url-text.util.js";

describe("URL text helpers", () => {
    it("cleans text as a browser does", () => {
        expect(cleanUrlText("\u0000 java\t\nscript:x \r")).toBe("javascript:x");
        expect(cleanUrlText("   ")).toBe("");
    });

    it("reads a URL or gives undefined", () => {
        expect(readUrl("/a", "https://example.com")?.href).toBe(
            "https://example.com/a",
        );
        expect(readUrl("http://[")).toBeUndefined();
    });

    it("cuts a URL into parts", () => {
        expect(splitUrl("/a#b?c")).toEqual({
            path: "/a",
            query: undefined,
            hash: "b?c",
        });
        expect(splitUrl("?#")).toEqual({ path: "", query: "", hash: "" });
    });

    it.each(["", "/a", "?", "#", "/a?b=1#c", "?b#?c", "//a.com?#x"])(
        "writes the parts of %s back as they were",
        (url) => {
            expect(writeUrlParts(splitUrl(url))).toBe(url);
        },
    );

    it.each([
        ["/a//", "/a"],
        ["/a/b", "/a/b"],
        ["//", ""],
        ["", ""],
    ])("trims the slashes of %s", (path, expected) => {
        expect(trimSlashes(path)).toBe(expected);
    });

    it.each([
        ["www.example.com", "example.com"],
        ["www.com", "www.com"],
        ["www2.example.com", "www2.example.com"],
        ["example.www.com", "example.www.com"],
    ])("removes www. from %s", (host, expected) => {
        expect(removeWwwPrefix(host)).toBe(expected);
    });

    it.each([
        ["localhost:3000", true],
        ["example.com:8080/a", true],
        ["127.0.0.1:80", true],
        ["[::1]:3000/a", true],
        ["[2001:DB8::1]:80", true],
        ["[::1]/a", false],
        ["[::1]:999999", false],
        ["tel:5551234", false],
        ["SMS:12345", false],
        ["sip:1001", false],
        ["sips:1001", false],
        ["mailto:a@b.com", false],
        ["http://a.com", false],
        ["a.com:999999", false],
    ])("tells whether %s starts with a host and port", (text, expected) => {
        expect(isHostWithPort(text)).toBe(expected);
    });

    it("reads a number above 65535 as no port", () => {
        expect(isHostWithPort("a.com:65535")).toBe(true);
        expect(isHostWithPort("a.com:65536")).toBe(false);
    });
});
