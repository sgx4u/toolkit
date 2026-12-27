import { describe, expect, it } from "vitest";
import type { CountTokensType } from "../types/chunk.type.js";
import { countTokens } from "../count-tokens/count-tokens.js";
import { chunkHtml } from "./chunk-html.js";

const countChars: CountTokensType = (text) => text.length;

/** The texts of the chunks, counted in characters and without overlap. */
function split(html: string, maxTokens: number): string[] {
    return chunkHtml({
        html,
        maxTokens,
        overlapTokens: 0,
        countTokens: countChars,
    }).map((chunk) => chunk.text);
}

describe("chunkHtml", () => {
    it("takes the bare HTML, with every default", () => {
        const html = "<p>Hello</p>";
        const chunks = chunkHtml(html);

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.text).toBe(html);
    });

    it("returns no chunk for empty or whitespace HTML", () => {
        expect(chunkHtml("")).toEqual([]);
        expect(chunkHtml("  \n")).toEqual([]);
    });

    it("cuts between block elements", () => {
        const html = "<p>One two three four</p><p>Five six seven eight</p>";
        const chunks = chunkHtml({
            html,
            maxTokens: 30,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks[0]!.text).toBe("<p>One two three four</p>");
        expect(chunks[1]!.text).toBe("<p>Five six seven eight</p>");
    });

    it("never cuts inside a tag, a comment or an entity", () => {
        const html =
            '<p title="a>b">Tom &amp; Jerry</p><!-- keep <b> --><p>Next</p>';
        const chunks = chunkHtml({
            html,
            maxTokens: 28,
            overlapTokens: 0,
            countTokens: countChars,
        });

        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(28);
            expect(
                chunk.text.includes("&am") && !chunk.text.includes("&amp;"),
            ).toBe(false);
            expect(
                chunk.text.includes("<!--") && !chunk.text.includes("-->"),
            ).toBe(false);
        }
    });

    it("reopens and closes elements so each chunk is well-formed", () => {
        const html = "<div><p>One two three four five six</p></div>";
        const chunks = chunkHtml({
            html,
            maxTokens: 24,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.text.startsWith("<div>")).toBe(true);
            expect(chunk.text.endsWith("</div>")).toBe(true);
            expect(chunk.tokenCount).toBeLessThanOrEqual(24);
        }
    });

    it("treats script content as text", () => {
        const html = "<script>const a = 1; const b = 2;</script>";
        const chunks = chunkHtml({
            html,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.text.startsWith("<script>")).toBe(true);
            expect(chunk.text.endsWith("</script>")).toBe(true);
        }
    });

    it("handles a void element", () => {
        const html = "<p>Hello<br>world and more words here</p>";
        const chunks = chunkHtml({
            html,
            maxTokens: 18,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.some((chunk) => chunk.text.includes("<br>"))).toBe(true);
    });

    it("throws when the reopened tags alone do not fit", () => {
        expect(() =>
            chunkHtml({
                html: "<div><p>Hi</p></div>",
                maxTokens: 6,
                overlapTokens: 0,
                countTokens: countChars,
            }),
        ).toThrow(RangeError);
    });

    it("reads comments, declarations, quotes, entities and unclosed tags", () => {
        const html = [
            "<!DOCTYPE html>",
            "<!-- note -->",
            "<div title='a>b' data-x=\"c>d\">",
            "<p>Tom &amp; Jerry &copy leftover &</p>",
            "<br/>",
            "<span>unclosed",
            "</div>",
            "</missing>",
            "<script>if (a < b) run();</script>",
            "<style></style>",
            "<?pi>",
            "<!-- unclosed",
        ].join("");
        const chunks = chunkHtml({
            html,
            maxTokens: 80,
            overlapTokens: 4,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(80);
        }
    });

    it("reads unclosed tags, declarations, scripts and odd entities", () => {
        const samples = [
            "<div><p>Hello there friend",
            "<div",
            "<!DOCTYPE html",
            "<script>alert(1)",
            "<p>A &foo-bar; B & C</p><p>More words here now</p>",
            '<div class="wide"></div><p>after</p>',
        ];
        for (const html of samples) {
            const chunks = chunkHtml({
                html,
                maxTokens: 80,
                overlapTokens: 0,
                countTokens: countChars,
            });
            expect(chunks.length).toBeGreaterThan(0);
        }
    });

    it("splits an empty element that does not fit with its wrappers", () => {
        expect(() =>
            chunkHtml({
                html: "<div><span></span></div>",
                maxTokens: 5,
                overlapTokens: 0,
                countTokens: countChars,
            }),
        ).toThrow(RangeError);
    });

    it("reads a < that starts no tag as text", () => {
        expect(split("<p>a < b and c is big</p><p>tail here</p>", 22)).toEqual([
            "<p>a < b and c is</p>",
            "<p>big</p>",
            "<p>tail here</p>",
        ]);
    });

    it.each(["&nbsp;", "&#160;", "&#xA0;", "&#10;", "&mdash;", "&#8212;"])(
        "ends a word at %s",
        (entity) => {
            const chunks = chunkHtml({
                html: `<p>Hello${entity}world and more</p>`,
                maxTokens: 20,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });
            expect(chunks.map(({ text }) => text)).toEqual([
                `<p>Hello${entity}</p>`,
                "<p>world and</p>",
                "<p>more</p>",
            ]);
        },
    );

    it.each(["&eacute;", "&#233;", "&#x1F600;", "&#99999999;"])(
        "keeps the word around %s together",
        (entity) => {
            const chunks = chunkHtml({
                html: `<p>one caf${entity}s</p>`,
                maxTokens: entity.length + 12,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });
            expect(chunks.map(({ text }) => text)).toContain(
                `<p>caf${entity}s</p>`,
            );
        },
    );

    it("keeps an entity whole when it cuts inside a word", () => {
        expect(split("<p>AT&amp;T&nbsp;x</p>", 13)).toEqual([
            "<p>AT</p>",
            "<p>&amp;T</p>",
            "<p>&nbsp;</p>",
            "<p>x</p>",
        ]);
    });

    it("makes several comments of one that does not fit", () => {
        expect(split("<!-- a long comment --><p>x</p>", 17)).toEqual([
            "<!--  a long -->",
            "<!-- comment -->",
            "<p>x</p>",
        ]);
        expect(split("<!--><p>one</p>", 10)).toEqual(["<!-->", "<p>one</p>"]);
    });

    it("throws when a void element does not fit", () => {
        expect(() => split('<p>x</p><img src="a-long-address">', 15)).toThrow(
            new RangeError(
                "chunkHtml: maxTokens must be at least the token count of one character or one tag with the open elements around it, received 15",
            ),
        );
    });

    it("writes no chunk for the whitespace around a split block", () => {
        expect(
            split("<div>\n<p>one two three four</p>\n<p>b</p></div>", 30),
        ).toEqual([
            "<div><p>one two</p></div>",
            "<div><p>three four</p></div>",
            "<div><p>b</p></div>",
        ]);
    });

    it("reads a closing tag with a space, and one left out", () => {
        expect(split("<div><b>one two three</div ><i>x</i>", 26)).toEqual([
            "<div><b>one two</b></div>",
            "<div><b>three</b></div>",
            "<i>x</i>",
        ]);
        expect(split("<ul><li>one two<li>three four</ul>", 27)).toEqual([
            "<ul><li>one two</ul>",
            "<ul><li>three four</ul>",
        ]);
        expect(split("<p>one two<div>three four</div>", 22)).toEqual([
            "<p>one two",
            "<div>three four</div>",
        ]);
    });

    it("packs inline elements of a long paragraph together", () => {
        expect(
            split("<p>one <b>two</b> three <i>four</i> five six</p>", 32),
        ).toEqual([
            "<p>one <b>two</b> three</p>",
            "<p><i>four</i> five six</p>",
        ]);
    });

    it("reads the content of a textarea as text", () => {
        expect(split("<textarea><b>one two three</textarea>", 32)).toEqual([
            "<textarea><b>one two</textarea>",
            "<textarea>three</textarea>",
        ]);
    });

    it("repeats the end of a chunk inside the same element", () => {
        const chunks = chunkHtml({
            html: "<body><p>One.</p><p>Two.</p><p>Three.</p></body>",
            maxTokens: 37,
            overlapTokens: 12,
            countTokens: countChars,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "<body><p>One.</p><p>Two.</p></body>",
            "<body><p>Two.</p><p>Three.</p></body>",
        ]);
    });

    it("marks the content in the input with start and end", () => {
        const html = "<div><p>one two three</p></div>";
        const chunks = chunkHtml({
            html,
            maxTokens: 26,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(
            chunks.map((chunk) => html.slice(chunk.start, chunk.end)),
        ).toEqual(["one two", "three"]);
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => chunkHtml({ html: "<p>a</p>", maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkHtml: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("keeps an HTML element open when its tag ends with a slash", () => {
        const read = (html: string): string[] =>
            chunkHtml({
                html,
                maxTokens: 28,
                overlapTokens: 0,
                countTokens: countChars,
            }).map((chunk) => chunk.text);

        expect(
            read("<div/>Hello world and more words here</div><p>tail</p>"),
        ).toEqual([
            "<div/>Hello world and</div>",
            "<div/>more words here</div>",
            "<p>tail</p>",
        ]);
        expect(read("<div />Hello world and more words</div>")).toEqual([
            "<div />Hello world and</div>",
            "<div />more words</div>",
        ]);
        for (const text of read(
            "<script/>a(1); b(); c(); d(); e();</script>",
        )) {
            expect(text).toMatch(/^<script\/>.*<\/script>$/);
        }
    });

    it("closes a tag that ends with a slash in SVG and MathML", () => {
        const read = (html: string): string[] =>
            chunkHtml({
                html,
                maxTokens: 30,
                overlapTokens: 0,
                countTokens: countChars,
            }).map((chunk) => chunk.text);

        expect(read("<svg/><p>one two three four</p>")).toEqual([
            "<svg/>",
            "<p>one two three four</p>",
        ]);
        expect(read("<svg><g/><text>one two three</text></svg>")).toEqual([
            "<svg><g/></svg>",
            "<svg><text>one</text></svg>",
            "<svg><text>two</text></svg>",
            "<svg><text>three</text></svg>",
        ]);
        expect(
            chunkHtml({
                html: "<svg><foreignObject><div/>one two</div></foreignObject></svg>",
                maxTokens: 57,
                overlapTokens: 0,
                countTokens: countChars,
            }).map((chunk) => chunk.text),
        ).toEqual([
            "<svg><foreignObject><div/>one</div></foreignObject></svg>",
            "<svg><foreignObject><div/>two</div></foreignObject></svg>",
        ]);
    });

    it("reads an entity without its semicolon and in upper case", () => {
        const read = (html: string, maxTokens: number): string[] =>
            chunkHtml({
                html,
                maxTokens,
                overlapTokens: 0,
                countTokens: countChars,
            }).map((chunk) => chunk.text);

        expect(read("<p>Hello&nbspworld and more</p>", 20)).toEqual([
            "<p>Hello&nbsp</p>",
            "<p>world and</p>",
            "<p>more</p>",
        ]);
        expect(read("<p>Tom&ampJerry and more words</p>", 18)).toEqual([
            "<p>Tom&amp</p>",
            "<p>Jerry and</p>",
            "<p>more words</p>",
        ]);
        expect(read("<p>Tom&AMP;Jerry and more words</p>", 18)).toEqual([
            "<p>Tom&AMP;</p>",
            "<p>Jerry and</p>",
            "<p>more words</p>",
        ]);
        expect(read("<p>one&#32two three</p>", 15)).toEqual([
            "<p>one&#32</p>",
            "<p>two</p>",
            "<p>three</p>",
        ]);
        expect(read("<p>AT&T rows here now</p>", 15)).toEqual([
            "<p>AT&T</p>",
            "<p>rows</p>",
            "<p>here now</p>",
        ]);
    });

    it("spells a closing tag as the opening tag is spelled", () => {
        expect(
            chunkHtml({
                html: "<DIV>one two</DIV>",
                maxTokens: 14,
                overlapTokens: 0,
                countTokens: countChars,
            }).map((chunk) => chunk.text),
        ).toEqual(["<DIV>one</DIV>", "<DIV>two</DIV>"]);
    });

    it("splits a long document", () => {
        const html = Array.from(
            { length: 40 },
            (_, index) => `<p>Paragraph number ${index} is here.</p>`,
        ).join("");
        const chunks = chunkHtml({
            html,
            maxTokens: 80,
            overlapTokens: 0,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(80);
        }
    });

    it("splits a preformatted text of very many lines", () => {
        const html = `<pre>${"A line of a log.\n".repeat(130_000)}</pre>`;

        expect(
            chunkHtml({ html, maxTokens: 100, overlapTokens: 0 }).length,
        ).toBeGreaterThan(1);
    }, 30_000);

    it("reads an apostrophe in an unquoted value as part of the value", () => {
        for (const html of [
            "<div data-n=O'Brien><p>one two three</p></div><p>four five six</p>",
            "<p title=it's>one two three</p><p title=it's>four five six</p>",
            "<a href=x?q='y><p>one two three</p></a><p>four five six</p>",
        ]) {
            const chunks = chunkHtml({
                html,
                maxTokens: 40,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });

            for (const { text } of chunks) {
                expect(text).toMatch(/^<.*>$/s);
                expect(text.match(/<p[\s>]/g)?.length).toBe(
                    text.match(/<\/p>/g)?.length,
                );
            }
        }
    });

    it("splits text under 5,000 nested open tags", () => {
        const chunks = chunkHtml({
            html: `${"<b>".repeat(5000)}one two`,
            maxTokens: 1,
            overlapTokens: 0,
            countTokens: (text) => text.split(" ").length,
        });

        expect(chunks.map(({ start, end }) => [start, end])).toEqual([
            [0, 15003],
            [15004, 15007],
        ]);
    });

    it.each([
        [
            "<select><optgroup label=a><option>one<optgroup label=b><option>two</select>",
            [
                "<select><optgroup label=a><option>one</select>",
                "<select><optgroup label=b><option>two</select>",
            ],
        ],
        [
            "<table><caption>one<tr><td>two</table>",
            ["<table><caption>one</table>", "<table><tr><td>two</table>"],
        ],
        [
            "<table><colgroup><col><tbody><tr><td>one two</table>",
            [
                "<table><colgroup><col></table>",
                "<table><tbody><tr><td>one two</table>",
            ],
        ],
    ])("closes the elements left open in %s", (html, expected) => {
        const chunks = chunkHtml({
            html,
            maxTokens: html.length - 1,
            overlapTokens: 0,
            countTokens: (value) => value.length,
        });

        expect(chunks.map(({ text }) => text)).toEqual(expected);
    });

    it.each(["<hr>", "<menu></menu>", "<search></search>"])(
        "closes a paragraph at %s",
        (block) => {
            const chunks = chunkHtml({
                html: `<p>one two${block}three four`,
                maxTokens: 18,
                overlapTokens: 0,
                countTokens: (value) => value.length,
            });

            expect(chunks.map(({ text }) => text)).not.toContain("<p>four</p>");
            expect(chunks.at(-1)!.text).toBe("three four");
        },
    );
});

describe("chunkHtml with a head whose closing tag is left out", () => {
    it("closes it where the body starts", () => {
        const chunks = chunkHtml({
            html: "<head><title>T</title><body><p>One two three.</p></body>",
            maxTokens: 35,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "<head><title>T</title>",
            "<body><p>One two three.</p></body>",
        ]);
    });
});

describe("chunkHtml with an indent above maxTokens", () => {
    it("names the indent in the error", () => {
        expect(() =>
            chunkHtml({
                html: `<pre>a\n${" ".repeat(30)}hello</pre>`,
                maxTokens: 30,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }),
        ).toThrow(
            new RangeError(
                "chunkHtml: maxTokens must be at least the token count of one character or one tag with the open elements around it and the indent of its line, received 30",
            ),
        );
    });
});

describe("chunkHtml with a CDATA section in SVG", () => {
    it("reads no tags inside it and writes each part as a section", () => {
        expect(split("<svg><![CDATA[ a > b <c> ddd eee ]]></svg>", 30)).toEqual(
            [
                "<svg><![CDATA[ a > b]]></svg>",
                "<svg><![CDATA[<c> ddd]]></svg>",
                "<svg><![CDATA[eee]]></svg>",
            ],
        );
    });
});

describe("chunkHtml and inline tags", () => {
    /** Tells whether every tag of a chunk is closed in the order it opened. */
    function isWellFormed(text: string): boolean {
        const open: string[] = [];
        for (const [, slash, name] of text.matchAll(/<(\/?)([a-z]+)[^>]*>/g)) {
            if (name === "br" || name === "img") continue;
            if (slash === "") open.push(name!);
            else if (open.pop() !== name) return false;
        }

        return open.length === 0;
    }

    const stripTags = (text: string): string => text.replace(/<[^>]*>/g, "");

    it.each([
        [
            "English",
            "en",
            'This is <em>un</em>believably good. Water is H<sub>2</sub>O, costs 1<b>,000</b>.50 and <a href="/x">the link</a>, then more. ',
        ],
        [
            "German",
            "de",
            "Die Donau<em>dampf</em>schifffahrt kostet 1.<b>234</b>,50 Euro. Siehe <a>hier</a>, bitte. Ein <i>Ge</i>sangbuch. ",
        ],
        [
            "Chinese",
            "zh",
            "今天<em>天</em>气很好。价格是<b>1</b>,234元。请看<a>说明</a>，然后继续阅读这些内容。",
        ],
    ])(
        "cuts %s text only between words, and not before a mark",
        (_, locale, line) => {
            const html = `<p>${line.repeat(3)}</p>`;
            const plain = stripTags(html);
            const segmenter = new Intl.Segmenter(locale, {
                granularity: "word",
            });
            const wordStarts = new Set(
                Array.from(segmenter.segment(plain), ({ index }) => index),
            );
            for (const maxTokens of [30, 45, 60]) {
                const chunks = chunkHtml({
                    html,
                    maxTokens,
                    overlapTokens: 0,
                    locale,
                    countTokens: (text) => stripTags(text).length,
                });

                expect(chunks.length).toBeGreaterThan(1);
                let from = 0;
                for (const { text, tokenCount } of chunks) {
                    const content = stripTags(text);
                    const start = plain.indexOf(content, from);
                    from = start + content.length;

                    expect(wordStarts.has(start), content).toBe(true);
                    expect(content).not.toMatch(/^[.,。，]/);
                    expect(tokenCount).toBeLessThanOrEqual(maxTokens);
                    expect(isWellFormed(text), text).toBe(true);
                }
            }
        },
    );

    it("keeps a mark with the link before it at the default size", () => {
        const line =
            'Install the <a href="/cli">command line tool</a>, then open <code>config.json</code>. Set the <em>region</em>, save it (see <a href="/r">regions</a>), and run <a href="/d">deploy</a>. ';
        for (const maxTokens of [800, 50]) {
            const chunks = chunkHtml({
                html: `<p>${line.repeat(60)}</p>`,
                maxTokens,
                overlapTokens: 0,
            });

            for (const { text } of chunks) {
                expect(stripTags(text)).not.toMatch(/^[.,)]/);
                expect(isWellFormed(text), text).toBe(true);
            }
        }
    });

    it("opens again the inline elements a cut falls inside", () => {
        expect(split("<p><b><i>one two three four</i></b></p>", 28)).toEqual([
            "<p><b><i>one two</i></b></p>",
            "<p><b><i>three</i></b></p>",
            "<p><b><i>four</i></b></p>",
        ]);
        expect(split("<p>Water is H<sub>2</sub>O and more</p>", 22)).toEqual([
            "<p>Water is</p>",
            "<p>H<sub>2</sub>O</p>",
            "<p>and more</p>",
        ]);
    });

    it("reads a br as a line break and an image as one thing", () => {
        expect(split("<p>one two<br>three four</p>", 20)).toEqual([
            "<p>one two<br></p>",
            "<p>three four</p>",
        ]);
        expect(split('<p>one two <img src="a b"> six</p>', 26)).toEqual([
            "<p>one two</p>",
            '<p><img src="a b"> six</p>',
        ]);
    });

    it("leaves no element empty before a cut at the space inside it", () => {
        expect(split('<p>one two <a href="/x">\n three</a></p>', 32)).toEqual([
            "<p>one two</p>",
            '<p><a href="/x">\n three</a></p>',
        ]);
    });

    it.each(["<!-- c -->", "<span></span>"])(
        "cuts between the nodes when a long row of %s cannot go with a word",
        (markup) => {
            const chunks = split(`<p>${markup.repeat(20)}one two</p>`, 40);

            expect(chunks.join("").split(markup)).toHaveLength(21);
            expect(chunks.at(-1)).toContain("one two");
            for (const chunk of chunks) {
                expect(chunk.length).toBeLessThanOrEqual(40);
                expect(isWellFormed(chunk), chunk).toBe(true);
            }
        },
    );

    it("keeps options and SVG text apart", () => {
        expect(
            split(
                "<select><option>one</option><option>two</option></select>",
                45,
            ),
        ).toEqual([
            "<select><option>one</option></select>",
            "<select><option>two</option></select>",
        ]);
    });

    it("reads through a comment inside a word", () => {
        expect(split("<p>one two<!-- -->three four</p>", 24)).toEqual([
            "<p>one</p>",
            "<p>two<!-- -->three</p>",
            "<p>four</p>",
        ]);
    });
});

describe("chunkHtml with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            chunkHtml({
                html: "<p>one two three four five six</p>",
                maxTokens: 14,
                overlapTokens: 0,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});

describe("chunkHtml with HTML cut off inside a tag", () => {
    it("keeps the unfinished tag as text", () => {
        const html = `<p>One two three</p><a href="x`;
        const chunks = chunkHtml({
            html,
            maxTokens: 22,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "<p>One two three</p>",
            `<a href="x`,
        ]);
    });
});

describe("chunkHtml when longer HTML counts fewer tokens", () => {
    it("keeps the chunks in the order of the HTML", () => {
        const html = '<svg></ul><img src="a">{> \n\n<em>> | =.---```\r\n ';
        const starts = chunkHtml({
            html,
            maxTokens: 10,
            overlapTokens: 8,
            countTokens,
        }).map((chunk) => chunk.start);

        expect(starts).toEqual([...starts].sort((a, b) => a - b));
    });
});
