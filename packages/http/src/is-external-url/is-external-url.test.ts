import { describe, expect, it } from "vitest";
import { isExternalUrl } from "./is-external-url.js";

const origin = "https://example.com";

describe("isExternalUrl", () => {
    it.each([
        "/a",
        "a/b",
        "?q=1",
        "#top",
        "",
        "https://example.com/x",
        "HTTPS://EXAMPLE.COM:443/x",
        "http://[",
        "https:path",
        "blob:https://example.com/1",
    ])("keeps %j on the site", (url) => {
        expect(isExternalUrl({ url, origin })).toBe(false);
    });

    it.each([
        "//evil.com",
        "/\\evil.com",
        "\\\\evil.com",
        "/\t/evil.com",
        "  //evil.com",
        "HTTPS://EVIL.COM",
        "https://example.com@evil.com",
        "https://example.com.evil.com",
        "https://xn--exmple-cua.com",
        "https://exämple.com",
        "http://example.com",
        "https://example.com:8443",
        "mailto:a@example.com",
        "javascript:alert(1)",
        "java\nscript:alert(1)",
        "data:text/html,x",
    ])("finds %j external", (url) => {
        expect(isExternalUrl({ url, origin })).toBe(true);
    });

    it("counts allowed origins as its own", () => {
        expect(
            isExternalUrl({
                url: "https://docs.example.com/a",
                origin,
                allowedOrigins: ["https://docs.example.com/"],
            }),
        ).toBe(false);
    });

    it.each(["example.com", "", "mailto:a@b.com"])(
        "refuses the origin %j",
        (bad) => {
            expect(() => isExternalUrl({ url: "/a", origin: bad })).toThrow(
                RangeError,
            );
            expect(() =>
                isExternalUrl({ url: "/a", origin, allowedOrigins: [bad] }),
            ).toThrow(RangeError);
        },
    );

    it("reads localhost:3000 without // as a scheme", () => {
        const origin = "http://localhost:3000";

        expect(isExternalUrl({ url: "localhost:3000/a", origin })).toBe(true);
        expect(isExternalUrl({ url: "//localhost:3000/a", origin })).toBe(
            false,
        );
    });
});
