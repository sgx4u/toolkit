import { describe, expect, it } from "vitest";
import { getRegistrableDomain } from "./get-registrable-domain.js";

/**
 * The cases of `tests/test_psl.txt` of the Public Suffix List, which are
 * dedicated to the public domain. An expected domain written in Unicode is
 * compared in the punycode the function returns.
 */
const listCases: [string, string | undefined][] = [
    ["COM", undefined],
    ["example.COM", "example.com"],
    ["WwW.example.COM", "example.com"],
    [".com", undefined],
    [".example", undefined],
    [".example.com", undefined],
    [".example.example", undefined],
    ["example", undefined],
    ["example.example", "example.example"],
    ["b.example.example", "example.example"],
    ["a.b.example.example", "example.example"],
    ["biz", undefined],
    ["domain.biz", "domain.biz"],
    ["b.domain.biz", "domain.biz"],
    ["a.b.domain.biz", "domain.biz"],
    ["com", undefined],
    ["example.com", "example.com"],
    ["b.example.com", "example.com"],
    ["a.b.example.com", "example.com"],
    ["uk.com", undefined],
    ["example.uk.com", "example.uk.com"],
    ["b.example.uk.com", "example.uk.com"],
    ["a.b.example.uk.com", "example.uk.com"],
    ["test.ac", "test.ac"],
    ["mm", undefined],
    ["c.mm", undefined],
    ["b.c.mm", "b.c.mm"],
    ["a.b.c.mm", "b.c.mm"],
    ["jp", undefined],
    ["test.jp", "test.jp"],
    ["www.test.jp", "test.jp"],
    ["ac.jp", undefined],
    ["test.ac.jp", "test.ac.jp"],
    ["www.test.ac.jp", "test.ac.jp"],
    ["kyoto.jp", undefined],
    ["test.kyoto.jp", "test.kyoto.jp"],
    ["ide.kyoto.jp", undefined],
    ["b.ide.kyoto.jp", "b.ide.kyoto.jp"],
    ["a.b.ide.kyoto.jp", "b.ide.kyoto.jp"],
    ["c.kobe.jp", undefined],
    ["b.c.kobe.jp", "b.c.kobe.jp"],
    ["a.b.c.kobe.jp", "b.c.kobe.jp"],
    ["city.kobe.jp", "city.kobe.jp"],
    ["www.city.kobe.jp", "city.kobe.jp"],
    ["ck", undefined],
    ["test.ck", undefined],
    ["b.test.ck", "b.test.ck"],
    ["a.b.test.ck", "b.test.ck"],
    ["www.ck", "www.ck"],
    ["www.www.ck", "www.ck"],
    ["us", undefined],
    ["test.us", "test.us"],
    ["www.test.us", "test.us"],
    ["ak.us", undefined],
    ["test.ak.us", "test.ak.us"],
    ["www.test.ak.us", "test.ak.us"],
    ["k12.ak.us", undefined],
    ["test.k12.ak.us", "test.k12.ak.us"],
    ["www.test.k12.ak.us", "test.k12.ak.us"],
    ["食狮.com.cn", "食狮.com.cn"],
    ["食狮.公司.cn", "食狮.公司.cn"],
    ["www.食狮.公司.cn", "食狮.公司.cn"],
    ["shishi.公司.cn", "shishi.公司.cn"],
    ["公司.cn", undefined],
    ["食狮.中国", "食狮.中国"],
    ["www.食狮.中国", "食狮.中国"],
    ["shishi.中国", "shishi.中国"],
    ["中国", undefined],
    ["xn--85x722f.com.cn", "xn--85x722f.com.cn"],
    ["xn--85x722f.xn--55qx5d.cn", "xn--85x722f.xn--55qx5d.cn"],
    ["www.xn--85x722f.xn--55qx5d.cn", "xn--85x722f.xn--55qx5d.cn"],
    ["shishi.xn--55qx5d.cn", "shishi.xn--55qx5d.cn"],
    ["xn--55qx5d.cn", undefined],
    ["xn--85x722f.xn--fiqs8s", "xn--85x722f.xn--fiqs8s"],
    ["www.xn--85x722f.xn--fiqs8s", "xn--85x722f.xn--fiqs8s"],
    ["shishi.xn--fiqs8s", "shishi.xn--fiqs8s"],
    ["xn--fiqs8s", undefined],
];

describe("getRegistrableDomain", () => {
    it.each(listCases)("reads %s as the list expects", (host, expected) => {
        expect(getRegistrableDomain(host)).toBe(
            expected && new URL(`http://${expected}`).hostname,
        );
    });

    it.each([
        ["https://user:pass@Shop.Example.CO.UK:8443/a?b#c", "example.co.uk"],
        ["//cdn.example.com/a.js", "example.com"],
        ["\\\\cdn.example.com", "example.com"],
        ["shop.example.com:3000/cart", "example.com"],
        ["shop.example.com/cart?next=https://evil.com", "example.com"],
        ["https://example.com@evil.com/", "evil.com"],
        ["https://evil.com\\@example.com/", "evil.com"],
        ["ssh://git@GIT.B\u00fccher.de/repo", "xn--bcher-kva.de"],
        ["  https://www.exam\nple.com  ", "example.com"],
        ["www.example.com.", "example.com"],
        ["www\u3002example\u3002com", "example.com"],
        ["_dmarc.example.com", "example.com"],
        ["a.b.compute.amazonaws.com", "a.b.compute.amazonaws.com"],
        ["user.github.io", "user.github.io"],
        ["deep.my-app.vercel.app", "my-app.vercel.app"],
    ])("reads %j", (url, expected) => {
        expect(getRegistrableDomain(url)).toBe(expected);
    });

    it.each([
        "",
        " ",
        "localhost",
        "localhost:3000",
        "http://127.0.0.1/a",
        "http://3232235521/",
        "1.2.3.4.",
        "http://[::1]:80/",
        "::1",
        "fe80::1",
        "github.io",
        "com.",
        "example.com..",
        "a..com",
        "*.example.com",
        "a,b.com",
        "not a host",
        "name@example.com",
        "mailto:name@example.com",
        "tel:5551234",
        "data:,example.com",
        "file:///etc/hosts",
        "/docs/example.com",
        "./example.com",
        "?q=example.com",
        "#example.com",
        "http://[",
        `${"a".repeat(250)}.com`,
    ])("gives undefined for %j", (url) => {
        expect(getRegistrableDomain(url)).toBeUndefined();
    });

    it("ignores the private part when asked", () => {
        const read = (url: string) =>
            getRegistrableDomain({ url, ignorePrivateSuffixes: true });

        expect(read("user.github.io")).toBe("github.io");
        expect(read("github.io")).toBe("github.io");
        expect(read("a.b.example.co.uk")).toBe("example.co.uk");
        expect(read("co.uk")).toBeUndefined();
    });
});
