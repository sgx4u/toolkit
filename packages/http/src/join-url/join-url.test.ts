import { describe, expect, it } from "vitest";
import { joinUrl } from "./join-url.js";

describe("joinUrl", () => {
    it.each([
        [["https://a.com", "users"], "https://a.com/users"],
        [
            ["https://a.com/api/", "/users/", "42/"],
            "https://a.com/api/users/42/",
        ],
        [["/api", "", "users"], "/api/users"],
        [["api", "users"], "api/users"],
        [["/", "users"], "/users"],
        [["", "users"], "users"],
        [["", "/users"], "/users"],
        [["", "//evil.com"], "/evil.com"],
        [["?a=1", "//evil.com"], "/evil.com?a=1"],
        [["//cdn.com/", "a.js"], "//cdn.com/a.js"],
        [
            ["https://a.com/api?k=1#top", "users?page=2"],
            "https://a.com/api/users?k=1&page=2#top",
        ],
        [["/a", "?b=1"], "/a?b=1"],
        [["/a?", "b#c"], "/a/b#c"],
        [["https://a.com"], "https://a.com"],
        [["https://", "a.com", "b"], "https://a.com/b"],
        [["WSS://", "/a.com"], "WSS://a.com"],
        [["//", "a.com"], "/a.com"],
        [["myapp://", "home"], "myapp://home"],
        [["com.example.app://", "/open", "1"], "com.example.app://open/1"],
        [["file://", "/tmp/a"], "file:///tmp/a"],
        [["file:///", "tmp/a"], "file:///tmp/a"],
        [[], ""],
    ])("joins %j", (parts, expected) => {
        expect(joinUrl(parts)).toBe(expected);
    });

    it.each([
        "//evil.com",
        "\\\\evil.com",
        "/\\evil.com",
        "\t//evil.com",
        " //evil.com",
    ])("never lets a later part name a host: %j", (part) => {
        expect(joinUrl(["/", part])).toBe("/evil.com");
    });

    it("does not change its input", () => {
        const parts = Object.freeze(["/a/", "/b"]);

        expect(joinUrl(parts)).toBe("/a/b");
    });

    it("trims the spaces around the base", () => {
        expect(joinUrl(["  https://a.com/api  ", "users"])).toBe(
            "https://a.com/api/users",
        );
    });

    it("keeps a part with a scheme after an empty base", () => {
        expect(joinUrl(["", "https://a.com/x"])).toBe("https://a.com/x");
    });
});
