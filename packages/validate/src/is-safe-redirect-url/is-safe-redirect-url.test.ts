import { describe, expect, it } from "vitest";
import { isSafeRedirectUrl } from "./is-safe-redirect-url.js";

const origin = "https://example.com";

describe("isSafeRedirectUrl", () => {
    it("matches every documented example", () => {
        expect(isSafeRedirectUrl({ text: "/account", origin })).toBe(true);
        expect(
            isSafeRedirectUrl({
                text: "https://example.com/account",
                origin,
            }),
        ).toBe(true);
        expect(isSafeRedirectUrl({ text: "https://evil.com", origin })).toBe(
            false,
        );
        expect(isSafeRedirectUrl({ text: "//evil.com", origin })).toBe(false);
    });

    it("keeps a full URL inside a query", () => {
        expect(
            isSafeRedirectUrl({
                text: "/login?next=https://evil.com//x",
                origin,
            }),
        ).toBe(true);
    });

    it("ignores an allowed origin it cannot read", () => {
        const allowedOrigins = ["*", "", "https://app.example.com/home"];

        expect(
            isSafeRedirectUrl({
                text: "https://app.example.com/x",
                origin,
                allowedOrigins,
            }),
        ).toBe(true);
        expect(
            isSafeRedirectUrl({
                text: "https://evil.com",
                origin,
                allowedOrigins,
            }),
        ).toBe(false);
    });

    it("accepts relative paths, queries, hashes and allowed origins", () => {
        expect(isSafeRedirectUrl({ text: "account", origin })).toBe(true);
        expect(isSafeRedirectUrl({ text: "?next=/home", origin })).toBe(true);
        expect(isSafeRedirectUrl({ text: "#top", origin })).toBe(true);
        expect(
            isSafeRedirectUrl({
                text: "https://app.example.com/x",
                origin,
                allowedOrigins: ["https://app.example.com"],
            }),
        ).toBe(true);
        expect(
            isSafeRedirectUrl({
                text: "https://EXAMPLE.com/x",
                origin,
            }),
        ).toBe(true);
        expect(
            isSafeRedirectUrl({
                text: "https://example.com:443/x",
                origin,
            }),
        ).toBe(true);
    });

    it.each([
        "//evil.com",
        "/\\evil.com",
        "\\\\evil.com",
        "https:evil.com",
        "https:/evil.com",
        "http:evil.com",
        "javascript:alert(1)",
        "data:text/html,hi",
        "https://user:pass@example.com",
        "https://evil.com",
        "https://example.com.evil.com",
        "",
        "\t/account",
        "/account\n",
        "\n/account",
        "https://example.com\\@evil.com",
        "///evil.com",
        "/\\/evil.com",
        "https:\\\\evil.com",
        " https:evil.com",
        " //evil.com",
        "/account ",
        "/..//evil.com",
        "https://example.com//evil.com",
        "/\t/evil.com",
        "HTTPS:/account",
        "vbscript:x",
        "blob:https://example.com/x",
        "https://example.com@evil.com",
        "https://example.com.",
        "ftp://example.com/x",
        "http://",
    ])("rejects the open-redirect payload %j", (text) => {
        expect(isSafeRedirectUrl({ text, origin })).toBe(false);
    });

    it("gives false for an unusable origin and a different port", () => {
        expect(
            isSafeRedirectUrl({ text: "/account", origin: "not an origin" }),
        ).toBe(false);
        expect(
            isSafeRedirectUrl({
                text: "/account",
                origin: "ftp://example.com",
            }),
        ).toBe(false);
        expect(
            isSafeRedirectUrl({
                text: "https://example.com:444/x",
                origin,
            }),
        ).toBe(false);
        expect(
            isSafeRedirectUrl({
                text: "http://example.com/x",
                origin,
            }),
        ).toBe(false);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "/account", origin });
        expect(isSafeRedirectUrl(input)).toBe(true);
        expect(input).toEqual({ text: "/account", origin });
    });
});
