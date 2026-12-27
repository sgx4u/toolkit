import { describe, expect, it } from "vitest";
import { extractUrls } from "./extract-urls.js";

describe("extractUrls", () => {
    it("finds http URLs and strips sentence punctuation", () => {
        expect(extractUrls("See https://example.com/docs.")).toEqual([
            "https://example.com/docs",
        ]);
        expect(extractUrls("see https://example.com.")).toEqual([
            "https://example.com",
        ]);
        expect(extractUrls("none")).toEqual([]);
        expect(extractUrls("")).toEqual([]);
        expect(extractUrls("(https://example.com/a)")).toEqual([
            "https://example.com/a",
        ]);
        expect(extractUrls("see http://a.co/wiki/Foo_(bar).")).toEqual([
            "http://a.co/wiki/Foo_(bar)",
        ]);
    });

    it("handles lists, quotes and hidden characters", () => {
        expect(
            extractUrls("http://a.co,https://b.co/x;http://c.co/?a,b"),
        ).toEqual(["http://a.co", "https://b.co/x", "http://c.co/?a,b"]);
        expect(extractUrls("[x](https://a.co) [https://a.co/b]")).toEqual([
            "https://a.co",
            "https://a.co/b",
        ]);
        expect(extractUrls("https://foo, and")).toEqual([]);
        expect(extractUrls("https://")).toEqual([]);
        expect(extractUrls("👨‍👩‍👧")).toEqual([]);
        expect(extractUrls("https://a.co/\uD800")).toEqual(["https://a.co/"]);
        expect(extractUrls("HTTPS://a.co")).toEqual(["HTTPS://a.co"]);
        expect(extractUrls("see https://😀.example.com/x")).toEqual([
            "https://😀.example.com/x",
        ]);
        expect(extractUrls("https://example.xn--p1ai")).toEqual([
            "https://example.xn--p1ai",
        ]);
        expect(extractUrls("https://localhost")).toEqual([]);
        expect(extractUrls("https://example.com:443/path")).toEqual([
            "https://example.com:443/path",
        ]);
        expect(extractUrls("https://a.co/\u200b")).toEqual(["https://a.co/"]);
        expect(extractUrls("https://a.co/<x>")).toEqual(["https://a.co/"]);
        expect(extractUrls("https://a.co/?q[]=1]")).toEqual([
            "https://a.co/?q[]=1",
        ]);
        expect(extractUrls("http")).toEqual([]);
        expect(extractUrls("https://a.co/\u200c")).toEqual([
            "https://a.co/\u200c",
        ]);
        expect(extractUrls("https://a.co/\uDC00")).toEqual(["https://a.co/"]);
    });

    it.each([
        ["詳しくはhttps://example.comをご覧ください", "https://example.com"],
        ["请访问 https://example.com查看详情", "https://example.com"],
        ["https://example.com는 좋아요", "https://example.com"],
        ["Read https://example.com—it is good", "https://example.com"],
        ["**https://a.com**", "https://a.com"],
        ["*https://a.com*", "https://a.com"],
        ["https://a.com's site", "https://a.com"],
        ["https://a.com-", "https://a.com"],
        ["{https://a.com}", "https://a.com"],
        ["https://a.com…and", "https://a.com"],
    ])("ends a bare host in %j", (text, url) => {
        expect(extractUrls(text)).toEqual([url]);
    });

    it.each([..."。，！？；：、"])("ends a URL at %s inside text", (mark) => {
        expect(extractUrls(`https://a.com/x${mark}然后`)).toEqual([
            "https://a.com/x",
        ]);
        expect(extractUrls(`https://a.com${mark}https://b.com${mark}`)).toEqual(
            ["https://a.com", "https://b.com"],
        );
    });

    it.each([..."…‘’“”«»‹›）】」』〉》"])(
        "leaves a trailing %s off",
        (mark) => {
            expect(extractUrls(`https://a.com/x${mark}`)).toEqual([
                "https://a.com/x",
            ]);
        },
    );

    it("ends at a full-width closing bracket the URL did not open", () => {
        expect(extractUrls("（https://a.com）然后")).toEqual(["https://a.com"]);
        expect(extractUrls("「https://a.com/（y）」と")).toEqual([
            "https://a.com/（y）",
        ]);
    });

    it("keeps matched full-width brackets", () => {
        expect(extractUrls("（https://a.com/x_（y））。")).toEqual([
            "https://a.com/x_（y）",
        ]);
        expect(extractUrls("《https://a.com/《y》》")).toEqual([
            "https://a.com/《y》",
        ]);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(extractUrls(`https://${"a".repeat(100_000)}`)).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("keeps a candidate only when it is a complete web address", () => {
        expect(extractUrls("https://example.com/path").length).toBe(1);
        expect(
            extractUrls("http://sub.example.co.uk:8080/a?b=c#d").length,
        ).toBe(1);
        expect(extractUrls("https://example.com.").length).toBe(1);
        expect(extractUrls("ftp://example.com")).not.toContain(
            "ftp://example.com",
        );
        expect(extractUrls("https://user:secret@example.com")).not.toContain(
            "https://user:secret@example.com",
        );
        expect(extractUrls("https://user@example.com")).not.toContain(
            "https://user@example.com",
        );
        expect(extractUrls("https://127.0.0.1")).not.toContain(
            "https://127.0.0.1",
        );
        expect(extractUrls("https://[::1]")).not.toContain("https://[::1]");
        expect(extractUrls("https://localhost")).not.toContain(
            "https://localhost",
        );
        expect(extractUrls("https://localhost.")).not.toContain(
            "https://localhost.",
        );
        expect(extractUrls("https://example")).not.toContain("https://example");
        expect(extractUrls("https://example.c0m")).not.toContain(
            "https://example.c0m",
        );
        expect(extractUrls("example.com")).not.toContain("example.com");
        expect(extractUrls("https:///example.com")).not.toContain(
            "https:///example.com",
        );
        expect(extractUrls("https://exa mple.com")).not.toContain(
            "https://exa mple.com",
        );
        expect(extractUrls("https://example.com/a\\b")).not.toContain(
            "https://example.com/a\\b",
        );
        expect(extractUrls("https://example.com/\uD800")).not.toContain(
            "https://example.com/\uD800",
        );
        expect(extractUrls("https://example.com/\uDC00")).not.toContain(
            "https://example.com/\uDC00",
        );
        expect(extractUrls("https://example.com/\uD83D\uDE00").length).toBe(1);
        expect(extractUrls("https://@example.com")).not.toContain(
            "https://@example.com",
        );
        expect(extractUrls("https://example.com:08")).not.toContain(
            "https://example.com:08",
        );
        expect(extractUrls("https://example.com:99999")).not.toContain(
            "https://example.com:99999",
        );
        expect(extractUrls("https://EXAMPLE.com").length).toBe(1);
        expect(extractUrls("https://127.1")).not.toContain("https://127.1");
        expect(extractUrls("https://münchen.de").length).toBe(1);
        expect(extractUrls("https://exam\u00ADple.com")).not.toContain(
            "https://exam\u00ADple.com",
        );
        expect(extractUrls(`https://${"a".repeat(64)}.com`)).not.toContain(
            `https://${"a".repeat(64)}.com`,
        );
        expect(extractUrls(`https://${"a.".repeat(127)}com`)).not.toContain(
            `https://${"a.".repeat(127)}com`,
        );
        expect(extractUrls("https://a..com")).not.toContain("https://a..com");
        expect(extractUrls("")).not.toContain("");
    });

    it("keeps a host that ends with a dot before a path", () => {
        expect(extractUrls("https://example.com./path")).toEqual([
            "https://example.com./path",
        ]);
    });
});

describe("extractUrls www addresses", () => {
    it("finds them as written", () => {
        expect(extractUrls("see www.example.com/a, or Www.a.org.")).toEqual([
            "www.example.com/a",
            "Www.a.org",
        ]);
        expect(extractUrls("www.com ftp://www.a.com a@www.a.com")).toEqual([]);
    });

    it.each([
        ["**https://example.com/docs**", "https://example.com/docs"],
        ["_https://a.com/x_.", "https://a.com/x"],
        ["~~https://a.com/x~~", "https://a.com/x"],
        ["**_https://a.com/x_**", "https://a.com/x"],
        ["**https://a.com/x.**", "https://a.com/x"],
        ["~~www.a.com/x~~", "www.a.com/x"],
        ["__www.a.com__", "www.a.com"],
        ["https://a.com/x**", "https://a.com/x**"],
        ["*see https://a.com/x_*", "https://a.com/x_*"],
    ])("strips the marks that wrap the URL in %j", (text, url) => {
        expect(extractUrls(text)).toEqual([url]);
    });

    it("finds no www address that an underscore joins to a word", () => {
        expect(extractUrls("_www.a.com a_www.b.com_")).toEqual([]);
    });
});

describe("extractUrls with other scripts after an address", () => {
    it.each([
        ["请访问https://a.com下载2.0版本", "https://a.com"],
        ["官网www.example.com欢迎访问.谢谢", "www.example.com"],
        ["https://www.naver.com에서.확인", "https://www.naver.com"],
        ["詳しくはhttps://a.co.jpをご覧ください.以上", "https://a.co.jp"],
        ["www.example.comからv2.0版", "www.example.com"],
        ["ไปที่https://a.comเพื่อดู.ครับ", "https://a.com"],
        ["زورواhttps://a.comللمزيد.شكرا", "https://a.com"],
        ["请在www.a.com下载setup.exe", "www.a.com"],
    ])("ends the address in %j at its domain", (text, url) => {
        expect(extractUrls(text)).toEqual([url]);
    });

    it.each([
        "https://abc中文.com",
        "www.abc中文.com",
        "https://例え.jp",
        "https://пример.рф",
        "www.example.中国",
    ])("keeps the international name %j whole", (url) => {
        expect(extractUrls(url)).toEqual([url]);
    });
});

describe("extractUrls brackets", () => {
    it("ends a URL at a closing bracket it did not open", () => {
        expect(
            extractUrls(
                "[https://a.com/x](https://a.com/x) https://a.com/y).[1]",
            ),
        ).toEqual(["https://a.com/x", "https://a.com/x", "https://a.com/y"]);
        expect(extractUrls("(https://a.com/a_(b)?c[]=1)")).toEqual([
            "https://a.com/a_(b)?c[]=1",
        ]);
    });
});

describe("extractUrls before two dots", () => {
    it("ends the domain there and keeps dots in a path", () => {
        expect(extractUrls("https://a.com...then")).toEqual(["https://a.com"]);
        expect(extractUrls("www.a.com...then")).toEqual(["www.a.com"]);
        expect(extractUrls("https://a.com/compare/a...b")).toEqual([
            "https://a.com/compare/a...b",
        ]);
    });

    it("reads a host of millions of characters", () => {
        const text = `www.${"a".repeat(10_000_000)} www.a.com`;
        expect(extractUrls(text)).toEqual(["www.a.com"]);
    });

    it("leaves a www. written against a number above U+FFFF", () => {
        expect(extractUrls("1www.a.com")).toEqual([]);
        expect(extractUrls("\u{1D7CF}www.a.com")).toEqual([]);
    });

    it.each([
        "https:///a.com",
        "https://[::1]/a",
        "https://münchen:x@b.com",
        "https://ada:x@b.com",
        "https://büc%68er.de",
    ])("refuses %j as a whole", (text) => {
        expect(extractUrls(text)).toEqual([]);
    });
});
