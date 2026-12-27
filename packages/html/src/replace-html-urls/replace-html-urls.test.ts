import { describe, expect, it } from "vitest";
import { replaceHtmlUrls } from "./replace-html-urls.js";
import type { HtmlUrlType } from "./replace-html-urls.type.js";

/** Every address of the HTML, as `replace` receives it. */
function listUrls(html: string): HtmlUrlType[] {
    const links: HtmlUrlType[] = [];
    replaceHtmlUrls({
        html,
        replace: (link) => {
            links.push(link);
            return undefined;
        },
    });

    return links;
}

/** Puts `/x/` before every address. */
function prefix(html: string): string {
    return replaceHtmlUrls({ html, replace: ({ url }) => `/x/${url}` });
}

describe("replaceHtmlUrls", () => {
    it("passes every kind of address in order", () => {
        const html =
            '<base href=/b/><a href="#top" ping="p q">t</a><img src=cid:logo><video poster=v.png><form action=f><button formaction=g></button></form><q cite=c></q><object data=d></object><div data=no></div><table background=bg><use xlink:href=u>';

        expect(
            listUrls(html).map(
                ({ tag, attribute, url }) => `${tag}.${attribute}=${url}`,
            ),
        ).toEqual([
            "base.href=/b/",
            "a.href=#top",
            "a.ping=p",
            "a.ping=q",
            "img.src=cid:logo",
            "video.poster=v.png",
            "form.action=f",
            "button.formaction=g",
            "q.cite=c",
            "object.data=d",
            "table.background=bg",
            "use.xlink:href=u",
        ]);
    });

    it("keeps everything it does not change", () => {
        const html =
            "<!DOCTYPE html>\r\n<HTML>\r\n<!-- <a href=no> -->\r\n<A  HREF='a'   title=x >Ünï &amp; 👨‍👩‍👧</A>\r\n<script>'<a href=no>'</script><p style='background:url(no)'></p>";

        expect(prefix(html)).toBe(html.replace("HREF='a'", "HREF='/x/a'"));
        expect(replaceHtmlUrls({ html, replace: ({ url }) => url })).toBe(html);
    });

    it("writes a changed value escaped and quoted", () => {
        expect(
            replaceHtmlUrls({
                html: "<a href=a?x=1&amp;y=2>",
                replace: ({ url }) => `${url}&z="'`,
            }),
        ).toBe('<a href="a?x=1&amp;y=2&amp;z=&quot;&#39;">');
        expect(prefix('<a href=" a ">')).toBe('<a href="/x/a">');
    });

    it("skips an empty value and the second of two attributes", () => {
        const html = '<a href><a href=""><a href="  ">';

        expect(listUrls(html)).toEqual([]);
        expect(prefix('<a href=a href="b">')).toBe('<a href="/x/a" href="b">');
    });

    it("replaces each candidate of a srcset and keeps descriptors", () => {
        expect(prefix('<img srcset=" a.png 1x,b.png 2x, c.png">')).toBe(
            '<img srcset=" /x/a.png 1x,/x/b.png 2x, /x/c.png">',
        );
        expect(
            listUrls(
                '<link imagesrcset="data:image/png;base64,AA== 1x, /w_10,h_2/a.png 100w,d.png,, e.png (1, 2), f.png">',
            ).map(({ url }) => url),
        ).toEqual([
            "data:image/png;base64,AA==",
            "/w_10,h_2/a.png",
            "d.png",
            "e.png",
            "f.png",
        ]);
    });

    it("keeps a new address one item of its list", () => {
        expect(
            replaceHtmlUrls({
                html: '<img srcset="a 1x"><a ping="b c">',
                replace: ({ url }) => (url === "c" ? undefined : ",n m,"),
            }),
        ).toBe('<img srcset="%2Cn%20m%2C 1x"><a ping=",n%20m, c">');
    });

    it("removes an item for an empty address", () => {
        expect(
            replaceHtmlUrls({
                html: '<img srcset="a 1x, b 2x" src="a">',
                replace: ({ url }) => (url === "a" ? "" : undefined),
            }),
        ).toBe('<img srcset=" b 2x" src="">');
    });

    it("edits at the right place with Windows line breaks", () => {
        expect(prefix('a\r\n\r\n<a\r\nhref="b\r\nc">\r\n<img src=d>')).toBe(
            'a\r\n\r\n<a\r\nhref="/x/b\nc">\r\n<img src="/x/d">',
        );
    });

    it("passes on the error of replace", () => {
        const replace = (): never => {
            throw new Error("no");
        };

        expect(() => replaceHtmlUrls({ html: "<a href=x>", replace })).toThrow(
            "no",
        );
    });
});
