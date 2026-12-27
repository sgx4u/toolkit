import { describe, expect, it } from "vitest";
import { findAddresses } from "./addresses.util.js";

const every = ["url", "email", "mention", "hashtag"] as const;

function read(text: string): string[] {
    return findAddresses(text, every).map(
        (address) =>
            `${address.kind}:${text.slice(address.start, address.end)}`,
    );
}

describe("findAddresses", () => {
    it.each([
        ["https://x.com/docs#install", ["url:https://x.com/docs#install"]],
        ["https://medium.com/@ada/post", ["url:https://medium.com/@ada/post"]],
        ["https://a.com/?to=b@x.com", ["url:https://a.com/?to=b@x.com"]],
        ["http://localhost/#a @b", ["mention:@b"]],
        ["ftp://ada@example.com/#a", []],
        ["www.example.com/@ada.", ["url:www.example.com/@ada"]],
        ["(WWW.Example.com)", ["url:WWW.Example.com"]],
        ["看www.example.com。", ["url:www.example.com"]],
        ["www.com see.www.a.com awww.a.com", []],
        ["www.ada@example.com", ["email:www.ada@example.com"]],
        ["@ada@mastodon.social", ["mention:@ada"]],
        [
            "#tag@x #go-https://a.com",
            ["hashtag:#tag", "hashtag:#go", "url:https://a.com"],
        ],
        ["#tagshttps://a.com", ["hashtag:#tags", "url:https://a.com"]],
        ["a#b@x.com", ["email:a#b@x.com"]],
        ["ada@web.grün.de", []],
        ["https://a.com,www.b.com", ["url:https://a.com", "url:www.b.com"]],
        ["详见https://a.com查看", ["url:https://a.com"]],
        ["https://a.com:8080查看", ["url:https://a.com:8080"]],
        ["www.a.co.jpです", ["url:www.a.co.jp"]],
        ["https://例え.jpです", ["url:https://例え.jp"]],
        ["https://пример.рф и", ["url:https://пример.рф"]],
        [
            "https://a.com*https://b.com*",
            ["url:https://a.com", "url:https://b.com"],
        ],
        ["https://a.com…#go", ["url:https://a.com", "hashtag:#go"]],
        ["https://a.com—ada@x.com", ["url:https://a.com", "email:ada@x.com"]],
        ["https://john.smith@x.com", []],
        ["https://a.com,b@c.com", ["url:https://a.com", "email:b@c.com"]],
        ["www.a.com;b@c.com", ["url:www.a.com", "email:b@c.com"]],
        ["https://john,smith@x.com", []],
        ["{https://a.com/x}", ["url:https://a.com/x"]],
        ["{a: https://a.com/{id}}.", ["url:https://a.com/{id}"]],
        ["https://a.com/x}", ["url:https://a.com/x}"]],
        ["**ada@x.com is the contact**", ["email:ada@x.com"]],
        ["_ada@x.com (work)_", ["email:ada@x.com"]],
        ["~~ada@x.com~~", ["email:ada@x.com"]],
        ["{ada@x.com} |b@x.co|", ["email:ada@x.com", "email:b@x.co"]],
        ["a_b*c~d@x.com", ["email:a_b*c~d@x.com"]],
        ["_a@x.co and b_c@x.co", ["email:_a@x.co", "email:b_c@x.co"]],
        ["_a@x.co\nend_", ["email:_a@x.co"]],
        ["_www.a.com/,*_www.b.com/_*", ["url:www.b.com/"]],
        ["https://a.com!@evil.com", []],
        [
            "**ada@x.com** __b@x.co__ _c@x.co_",
            ["email:ada@x.com", "email:b@x.co", "email:c@x.co"],
        ],
        ["**ada@x.com.**", ["email:ada@x.com"]],
        [
            "*_d@x.co_* _e@x.co *f@x.co",
            ["email:d@x.co", "email:_e@x.co", "email:*f@x.co"],
        ],
        [
            "#می\u200cخوام @می\u200cخوام",
            ["hashtag:#می\u200cخوام", "mention:@می\u200cخوام"],
        ],
        ["#ශ්\u200dරී", ["hashtag:#ශ්\u200dරී"]],
        ["#a\u200c @b\u200d😀 #\u200cc", ["hashtag:#a", "mention:@b"]],
    ])("reads %j", (text, expected) => {
        expect(read(text)).toEqual(expected);
    });

    it("keeps only the kinds asked for", () => {
        expect(findAddresses("#a https://b.com/#c", ["hashtag"])).toEqual([
            { kind: "hashtag", start: 0, end: 2 },
        ]);
        expect(findAddresses("#a", [])).toEqual([]);
    });

    it.each([
        "(www.".repeat(20_000),
        "http://".repeat(14_000),
        "://".repeat(33_000),
        "a@b.co ".repeat(14_000),
        "www.a.com*".repeat(10_000),
        "www.ab*".repeat(14_000),
        "https://a.com*".repeat(7_000),
        "*".repeat(50_000) + "a@b.co",
    ])("finishes a long hostile input quickly", (text) => {
        const started = Date.now();
        read(text);
        expect(Date.now() - started).toBeLessThan(2000);
    });
});
