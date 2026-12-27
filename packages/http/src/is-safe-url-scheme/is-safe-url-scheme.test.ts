import { describe, expect, it } from "vitest";
import { isSafeUrlScheme } from "./is-safe-url-scheme.js";

describe("isSafeUrlScheme", () => {
    it.each([
        "https://a.com",
        "HTTP://a.com",
        "mailto:a@b.com",
        "tel:+123",
        "/about",
        "about",
        "//evil.com",
        "/\\evil.com",
        "?a=javascript:1",
        "#a:b",
        "",
        "/a:b",
        "%6Aavascript:alert(1)",
        "java\u0000script:alert(1)",
    ])("accepts %j", (url) => {
        expect(isSafeUrlScheme(url)).toBe(true);
    });

    it.each([
        "javascript:alert(1)",
        "JaVaScRiPt:alert(1)",
        "java\nscript:alert(1)",
        "java\tscript:alert(1)",
        "javascript\r:alert(1)",
        " \u0001javascript:alert(1)",
        "vbscript:x",
        "data:text/html,<script>1</script>",
        "file:///etc/passwd",
        "localhost:3000",
        "http://[",
    ])("refuses %j", (url) => {
        expect(isSafeUrlScheme(url)).toBe(false);
    });

    it("takes its own list and never allows script schemes", () => {
        expect(
            isSafeUrlScheme({ url: "data:,a", allowedSchemes: ["DATA:"] }),
        ).toBe(true);
        for (const scheme of ["javascript", "vbscript"]) {
            expect(
                isSafeUrlScheme({
                    url: `${scheme}:1`,
                    allowedSchemes: [scheme],
                }),
            ).toBe(false);
        }
        expect(
            isSafeUrlScheme({ url: "https://a.com", allowedSchemes: [] }),
        ).toBe(false);
    });
});
