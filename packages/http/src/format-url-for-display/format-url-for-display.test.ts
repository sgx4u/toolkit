import { toPunycode } from "@sgx4u/string";
import { describe, expect, it } from "vitest";
import { formatMailtoUrl } from "../format-mailto-url/format-mailto-url.js";
import { formatUrlForDisplay } from "./format-url-for-display.js";

describe("formatUrlForDisplay", () => {
    it.each([
        ["https://www.Example.com/", "example.com"],
        [
            "http://user:pw@example.com:8080/a/?q=1#h",
            "example.com:8080/a?q=1#h",
        ],
        ["https://google.com@evil.com/", "evil.com"],
        ["https://www.com", "www.com"],
        ["//www.a.com/x", "a.com/x"],
        ["localhost:3000/", "localhost:3000"],
        ["example.com/docs/", "example.com/docs"],
        ["/docs/", "/docs"],
        ["/docs/?a=1#b", "/docs?a=1#b"],
        ["/", "/"],
        ["", ""],
        [
            "https://a.com/%C3%A9%20%2F%3F%23%25%E2%80%AE/%FF",
            "a.com/é%20%2F%3F%23%25%E2%80%AE/%FF",
        ],
        ["/a\u202Eb c", "/a%E2%80%AEb%20c"],
        ["https://ex.com/%5Cevil?q=%5c", "ex.com/%5Cevil?q=%5C"],
        ["[::1]:3000/a/", "[::1]:3000/a"],
        ["mailto:a@b.com?subject=Hi%20x", "a@b.com?subject=Hi%20x"],
        ["tel:+123", "+123"],
        ["ftp://a.com/x", "ftp://a.com/x"],
        ["javascript:alert(1)", "javascript:alert(1)"],
    ])("shows %j", (url, expected) => {
        expect(formatUrlForDisplay(url)).toBe(expected);
    });

    it.each([
        "bücher.de",
        "пример.рф",
        "日本語.jp",
        "한국.kr",
        "παράδειγμα.ελ",
    ])("shows the host %s in its letters", (host) => {
        expect(formatUrlForDisplay(`https://${toPunycode(host)}`)).toBe(host);
    });

    it.each(["аpple.com", "аррӏе.com", "ρay.com"])(
        "keeps the lookalike host %s in punycode",
        (host) => {
            expect(formatUrlForDisplay(`https://${host}`)).toBe(
                toPunycode(host),
            );
        },
    );

    it.each([
        ["mailto:billing@аpple.com", "billing@xn--pple-43d.com"],
        ["mailto:a@аpple.com,b@bücher.de", "a@xn--pple-43d.com,b@bücher.de"],
        ["mailto:a@xn--bcher-kva.de?subject=x", "a@bücher.de?subject=x"],
        ["mailto:jos%C3%A9@example.com", "josé@example.com"],
        ["mailto:a%40trusted.com@evil.com", "a%40trusted.com@evil.com"],
        ["mailto:a@%D0%B0pple%20.com", "a@%D0%B0pple%20.com"],
        [
            "sip:alice@аpple.com:5060;transport=tcp",
            "sip:alice@xn--pple-43d.com:5060;transport=tcp",
        ],
        ["xmpp:a@аpple.com/home", "xmpp:a@xn--pple-43d.com/home"],
    ])("shows the domain of the address %j as a host", (url, expected) => {
        expect(formatUrlForDisplay(url)).toBe(expected);
    });

    it.each([
        ["wss://trusted.com@evil.com/x", "wss://evil.com…"],
        ["ftp://files.example.com/a/b", "ftp://files.example.com…"],
        ["ssh://git:pw@example.com:22/repo", "ssh://example.com:22…"],
        ["\\\\evil.example.com/a", "evil.example.com…"],
        ["sms:+15551234567?body=Hello", "sms:+15551234567…"],
        ["sip:alice@example.com", "sip:alice@example.com"],
    ])("never cuts or disguises the host of %j", (url, expected) => {
        expect(formatUrlForDisplay({ url, maximumLength: 10 })).toBe(expected);
    });

    it("keeps an encoded host of another scheme encoded", () => {
        expect(formatUrlForDisplay("ssh://аpple.com/x")).toBe(
            "ssh://%D0%B0pple.com/x",
        );
    });

    it("shows the + of an address and of a number", () => {
        const url = formatMailtoUrl({ to: "john+news@x.com" });

        expect(formatUrlForDisplay(url)).toBe("john+news@x.com");
        expect(formatUrlForDisplay("tel:%2B15551234")).toBe("+15551234");
    });

    it("keeps a host with a dotless i in punycode", () => {
        expect(formatUrlForDisplay("https://wıkipedia.org")).toBe(
            toPunycode("wıkipedia.org"),
        );
    });

    it("cuts the rest and never the host", () => {
        const url = "https://example.com/abcdef";

        expect(formatUrlForDisplay({ url, maximumLength: 18 })).toBe(
            "example.com/abcdef",
        );
        expect(formatUrlForDisplay({ url, maximumLength: 14 })).toBe(
            "example.com/a…",
        );
        expect(formatUrlForDisplay({ url, maximumLength: 3 })).toBe(
            "example.com…",
        );
        expect(
            formatUrlForDisplay({
                url: "https://example.com",
                maximumLength: 3,
            }),
        ).toBe("example.com");
        expect(formatUrlForDisplay({ url: "/a😀😀", maximumLength: 4 })).toBe(
            "/a😀😀",
        );
        expect(formatUrlForDisplay({ url: "/a😀😀", maximumLength: 3 })).toBe(
            "/a…",
        );
    });

    it("gives undefined for a URL it cannot read", () => {
        expect(formatUrlForDisplay("http://[")).toBeUndefined();
    });

    it.each([0, -1, 2.5, Number.NaN])(
        "refuses the maximum length %d",
        (maximumLength) => {
            expect(() =>
                formatUrlForDisplay({ url: "a", maximumLength }),
            ).toThrow("formatUrlForDisplay: maximumLength");
        },
    );
});
