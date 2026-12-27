import { describe, expect, it } from "vitest";
import { addHtmlHeadingIds } from "./add-html-heading-ids.js";

describe("addHtmlHeadingIds", () => {
    it("adds ids and lists the headings", () => {
        expect(
            addHtmlHeadingIds(
                "<!doctype html>\r\n<H1 class=a>Café <em>&amp;</em> Tea</H1>\r\n<h3>one<br>two</h3>",
            ),
        ).toEqual({
            html: '<!doctype html>\r\n<H1 id="cafe-tea" class=a>Café <em>&amp;</em> Tea</H1>\r\n<h3 id="one-two">one<br>two</h3>',
            headings: [
                { level: 1, text: "Café & Tea", id: "cafe-tea" },
                { level: 3, text: "one two", id: "one-two" },
            ],
        });
    });

    it("keeps an id and avoids every id in the HTML", () => {
        const { html, headings } = addHtmlHeadingIds(
            '<h2>a</h2><h2>a</h2><h2 id="mine">a</h2><div id=a></div><h2>a 1</h2><p id="a-2">',
        );

        expect(headings.map(({ id }) => id)).toEqual([
            "a-1",
            "a-3",
            "mine",
            "a-1-1",
        ]);
        expect(html).toContain('<h2 id="mine">a</h2>');
    });

    it("fills an empty id", () => {
        expect(
            addHtmlHeadingIds('<h1 id="">a</h1><h1 id>b</h1><h1 id=>c</h1>')
                .html,
        ).toBe('<h1 id="a">a</h1><h1 id="b">b</h1><h1 id="c">c</h1>');
    });

    it("works in other scripts and without letters", () => {
        expect(
            addHtmlHeadingIds(
                "<h1>हिन्दी भाषा</h1><h1>中文</h1><h1>?!</h1><h1>🎉</h1>",
            ).headings.map(({ id }) => id),
        ).toEqual(["हिन्दी-भाषा", "中文", "heading", "heading-1"]);
    });

    it("ends the text of an unclosed heading at the next one", () => {
        expect(
            addHtmlHeadingIds("<h1>a<h2>b").headings.map(({ text }) => text),
        ).toEqual(["a", "b"]);
    });

    it("leaves out empty and unseen headings", () => {
        const html =
            "<h1> </h1><h2><img src=a></h2><template><h2>t</h2></template><h7>x</h7>";

        expect(addHtmlHeadingIds(html)).toEqual({ html, headings: [] });
    });
});
