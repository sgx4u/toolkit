import { describe, expect, it } from "vitest";
import { findXmlElements, formatXml, parseXml } from "../index.js";
import type { XmlElementNodeType, XmlNodeType } from "../index.js";

function element(
    name: string,
    children: XmlNodeType[] = [],
    attributes: Record<string, string> = {},
): XmlElementNodeType {
    return { type: "element", name, attributes, children };
}

function text(value: string): XmlNodeType {
    return { type: "text", text: value };
}

function textAt(root: XmlElementNodeType, path: string): string | undefined {
    const node = findXmlElements({ element: root, path })[0]?.children[0];

    return node?.type === "text" ? node.text : undefined;
}

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/feed.xsl"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>NASA Breaking News</title>
    <link>http://www.nasa.gov/</link>
    <atom:link href="http://www.nasa.gov/rss/dyn/breaking_news.rss" rel="self" type="application/rss+xml" />
    <language>en-us</language>
    <item>
      <title>Louisiana Students to Hear from NASA Astronauts &amp; Staff</title>
      <link>http://www.nasa.gov/press-release/louisiana-students</link>
      <description><![CDATA[<p>Students will speak <b>live</b>.</p>]]></description>
      <guid isPermaLink="false">007</guid>
      <media:thumbnail url="https://example.com/a.jpg?w=1&amp;h=2" width="75"/>
    </item>
  </channel>
</rss>
`;

const atom = `\uFEFF<?xml version="1.0" encoding="utf-8"?>\r
<feed xmlns="http://www.w3.org/2005/Atom">\r
  <title>Example Feed</title>\r
  <link href="http://example.org/"/>\r
  <updated>2003-12-13T18:30:02Z</updated>\r
  <author>\r
    <name>John Doe</name>\r
  </author>\r
  <entry>\r
    <title>Atom-Powered Robots Run Amok</title>\r
    <link rel="alternate" href="http://example.org/2003/12/13/atom03"/>\r
    <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>Some <em>text</em> <strong>here</strong>.</p></div></content>\r
  </entry>\r
</feed>\r
`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
   <url>
      <loc>http://www.example.com/</loc>
      <lastmod>2005-01-01</lastmod>
      <changefreq>monthly</changefreq>
      <priority>0.8</priority>
   </url>
   <url>
      <loc>http://www.example.com/catalog?item=12&amp;desc=vacation_hawaii</loc>
   </url>
</urlset>`;

const s3Error = `<?xml version="1.0" encoding="UTF-8"?>
<Error><Code>NoSuchKey</Code><Message>The specified key does not exist.</Message><Key>photos/2024/&#x41;.jpg</Key><RequestId>4442587FB7D0A2F9</RequestId><HostId>a+b/c==</HostId></Error>`;

describe("parseXml on real documents", () => {
    it("reads an RSS feed", () => {
        const feed = parseXml(rss)!;
        expect(feed.name).toBe("rss");
        expect(textAt(feed, "channel/link")).toBe("http://www.nasa.gov/");
        expect(textAt(feed, "channel/item/title")).toBe(
            "Louisiana Students to Hear from NASA Astronauts & Staff",
        );
        expect(textAt(feed, "channel/item/description")).toBe(
            "<p>Students will speak <b>live</b>.</p>",
        );
        expect(textAt(feed, "channel/item/guid")).toBe("007");
        expect(
            findXmlElements({
                element: feed,
                path: "channel/item/media:thumbnail",
            })[0]?.attributes,
        ).toEqual({ url: "https://example.com/a.jpg?w=1&h=2", width: "75" });
    });

    it("reads an Atom feed with a byte order mark and CRLF", () => {
        const feed = parseXml(atom)!;
        expect(feed.children).toHaveLength(5);
        expect(textAt(feed, "author/name")).toBe("John Doe");
        expect(
            findXmlElements({ element: feed, path: "entry/content/div/p" })[0],
        ).toEqual(
            element("p", [
                text("Some "),
                element("em", [text("text")]),
                text(" "),
                element("strong", [text("here")]),
                text("."),
            ]),
        );
    });

    it("reads a sitemap", () => {
        const map = parseXml(sitemap)!;
        const addresses = findXmlElements({ element: map, path: "url/loc" });
        expect(addresses.map((address) => address.children[0])).toEqual([
            text("http://www.example.com/"),
            text("http://www.example.com/catalog?item=12&desc=vacation_hawaii"),
        ]);
    });

    it("reads an S3 error body", () => {
        const error = parseXml(s3Error)!;
        expect(textAt(error, "Code")).toBe("NoSuchKey");
        expect(textAt(error, "Key")).toBe("photos/2024/A.jpg");
    });

    it("reads each of them the same after writing", () => {
        for (const document of [rss, atom, sitemap, s3Error]) {
            const tree = parseXml(document)!;
            expect(parseXml(formatXml({ element: tree }))).toEqual(tree);
        }
    });
});

describe("parseXml", () => {
    it("decodes references and keeps CDATA with the text around it", () => {
        expect(
            parseXml(
                "<a>&lt;&gt;&amp;&apos;&quot;&#128512;<![CDATA[&x]]>y</a>",
            ),
        ).toEqual(element("a", [text("<>&'\"\u{1F600}&xy")]));
    });

    it("normalizes spaces in values, but not referenced ones", () => {
        expect(parseXml('<a x="1\r\n\t2&#10;3" y=\'"\'/>')).toEqual(
            element("a", [], { x: "1  2\n3", y: '"' }),
        );
    });

    it("keeps comments and drops processing instructions", () => {
        expect(parseXml("<a>x<?p q?>y<!--c-->z</a>")).toEqual(
            element("a", [
                text("xy"),
                { type: "comment", text: "c" },
                text("z"),
            ]),
        );
        expect(parseXml("<!--a--><?p?> <a/> <!--b--><?p?>\n")).toEqual(
            element("a"),
        );
    });

    it("leaves out the layout of the file only", () => {
        expect(parseXml("<a>\n  <b> </b>\n</a>")).toEqual(
            element("a", [element("b", [text(" ")])]),
        );
        expect(parseXml("<a>\n  \n</a>")).toEqual(
            element("a", [text("\n  \n")]),
        );
        expect(parseXml("<a>x\n<b/>\n</a>")?.children).toHaveLength(3);
        expect(parseXml("<a><b/> <b/></a>")?.children).toHaveLength(3);
        for (const kept of ["&#10;", "<![CDATA[\n]]>"]) {
            expect(parseXml(`<a>${kept}<b/></a>`)?.children).toHaveLength(2);
        }
    });

    it("keeps every space under xml:space", () => {
        const tree = parseXml(
            '<a xml:space="preserve">\n<b>\n<c/></b><d xml:space="default">\n<c/></d></a>',
        )!;
        expect(tree.children).toHaveLength(3);
        expect(textAt(tree, "b")).toBe("\n");
        expect(findXmlElements({ element: tree, path: "d" })[0]).toEqual(
            element("d", [element("c")], { "xml:space": "default" }),
        );
    });

    it("keeps __proto__ and constructor as ordinary names", () => {
        const tree = parseXml('<__proto__ __proto__="1" constructor="2"/>')!;
        expect(Object.keys(tree.attributes)).toEqual([
            "__proto__",
            "constructor",
        ]);
        expect(Object.getPrototypeOf(tree.attributes)).toBe(Object.prototype);
    });

    it.each([
        '<?xml version="1.0" standalone="yes"?><a/>',
        '<?xml version="1.0" encoding="UTF-8" standalone="no" ?><a/>',
        "<!DOCTYPE a><a/>",
        '<!DOCTYPE a SYSTEM "a>.dtd"><a/>',
        "<a><![CDATA[]]></a>",
    ])("reads %s", (xml) => {
        expect(parseXml(xml)).toEqual(element("a"));
    });

    it.each(["<!DOCTYPE 1a><a/>", "<!DOCTYPE a [<?pi ]><a/>"])(
        "refuses %s",
        (xml) => {
            expect(parseXml(xml)).toBeUndefined();
        },
    );

    it("skips a DOCTYPE and never expands what it declares", () => {
        const doctype = `<!DOCTYPE a PUBLIC "-//x>//EN" "a.dtd" [
            <!ENTITY lol "lol">
            <!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;">
            <!ENTITY file SYSTEM "file:///etc/passwd">
            <!ATTLIST a x CDATA "default">
            <!-- ]> --> <?p ]> ?>
        ]>`;
        expect(parseXml(`${doctype}<a/>`)).toEqual(element("a"));
        expect(parseXml(`${doctype}<a>&lol2;</a>`)).toBeUndefined();
        expect(parseXml(`${doctype}<a x="&file;"/>`)).toBeUndefined();
    });

    it("gives undefined for text that is not well formed", () => {
        const invalid = [
            "",
            " ",
            "text",
            "<a>",
            "<a></b>",
            "<a><b></a></b>",
            "<a/><b/>",
            "<a/>x",
            "x<a/>",
            "</a>",
            "<1/>",
            "< a/>",
            "<a x=1/>",
            "<a x/>",
            '<a x:="1"y="2"/>',
            '<a x="1" x="2"/>',
            '<a x="<"/>',
            '<a x="&"/>',
            '<a x="1/>',
            "<a></a x>",
            "<a>&nbsp;</a>",
            "<a>&#0;</a>",
            "<a>&#x110000;</a>",
            "<a>&#xD800;</a>",
            "<a>& b</a>",
            "<a>]]></a>",
            "<a><!-- -- --></a>",
            "<a><!--x---></a>",
            "<a><!--</a>",
            "<a><![CDATA[x</a>",
            "<a><?xml x?></a>",
            "<a><??></a>",
            "<a><?p</a>",
            "<a><?p!?></a>",
            "<a><!x></a>",
            "<![CDATA[x]]><a/>",
            ' <?xml version="1.0"?><a/>',
            '<?xml encoding="UTF-8"?><a/>',
            "<!DOCTYPE><a/>",
            "<!DOCTYPE a [<a/>",
            "<!DOCTYPE a [[]]><a/>",
            "<!DOCTYPE a ]><a/>",
            "<!DOCTYPE a <><a/>",
            '<!DOCTYPE a "><a/>',
            "<!DOCTYPE a [] x><a/>",
            "<!DOCTYPE a><!DOCTYPE a><a/>",
            "<a>\u0000</a>",
            "<a>\uD800</a>",
        ];
        for (const source of invalid) {
            expect(parseXml(source), source).toBeUndefined();
        }
    });

    it("reads an element 500 deep and no deeper", () => {
        const nest = (depth: number): string =>
            "<a>".repeat(depth) + "</a>".repeat(depth);
        expect(parseXml(nest(500))).toBeDefined();
        expect(parseXml(nest(501))).toBeUndefined();
        expect(
            parseXml(`${"<a>".repeat(500)}<b/>${"</a>".repeat(500)}`),
        ).toBeUndefined();
    });
});
