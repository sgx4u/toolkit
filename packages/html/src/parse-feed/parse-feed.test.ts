import { describe, expect, it } from "vitest";
import { parseFeed } from "./parse-feed.js";
import type { FeedItemType, FeedType } from "../types/feed.type.js";

function read(text: string, url?: string): FeedType {
    const result = parseFeed(url === undefined ? { text } : { text, url });
    if (!result.success) throw new Error(result.reason);
    return result.feed;
}

function rss(channel: string, attributes = ""): string {
    return `<rss version="2.0" ${attributes}><channel><title>T</title>${channel}</channel></rss>`;
}

function readItem(item: string, attributes = ""): FeedItemType {
    return read(rss(`<item>${item}</item>`, attributes)).items[0]!;
}

function atom(content: string, attributes = ""): string {
    return `<feed xmlns="http://www.w3.org/2005/Atom" ${attributes}>${content}</feed>`;
}

const contentNs = 'xmlns:content="http://purl.org/rss/1.0/modules/content/"';
const itunesNs = 'xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"';

describe("parseFeed formats", () => {
    it("reads RSS 2.0 with the repairs of the module goal", () => {
        expect(
            parseFeed(
                '<rss version="2.0"><channel><title>News</title><link>https://a.com/</link><item><title>R&D&nbsp;day</title><guid>https://a.com/1</guid></item></channel></rss>',
            ),
        ).toEqual({
            success: true,
            format: "rss",
            feed: {
                title: "News",
                url: "https://a.com/",
                items: [
                    {
                        id: "https://a.com/1",
                        url: "https://a.com/1",
                        title: "R&D\u00A0day",
                    },
                ],
            },
        });
    });

    it("reads RSS 1.0, its items beside the channel", () => {
        const text = `<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://a.com/rss"><title>News</title><link>https://a.com/</link><description>D</description></channel>
  <image><url>https://a.com/i.png</url></image>
  <item rdf:about="urn:one"><title>One</title><link>https://a.com/1</link><dc:date>2026-01-02</dc:date><dc:creator>Ada</dc:creator><dc:subject>x</dc:subject><dc:language>en</dc:language></item>
</rdf:RDF>`;

        expect(parseFeed(text)).toEqual({
            success: true,
            format: "rss1",
            feed: {
                title: "News",
                url: "https://a.com/",
                description: "D",
                image: "https://a.com/i.png",
                items: [
                    {
                        id: "urn:one",
                        url: "https://a.com/1",
                        title: "One",
                        publishedAt: new Date("2026-01-02T00:00:00Z"),
                        authors: [{ name: "Ada" }],
                        categories: ["x"],
                        language: "en",
                    },
                ],
            },
        });
    });

    it("reads the shape of a YouTube feed", () => {
        const feed = read(`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <link rel="self" href="http://www.youtube.com/feeds/videos.xml?channel_id=1"/>
 <id>yt:channel:1</id>
 <title>Channel</title>
 <link rel="alternate" href="https://www.youtube.com/channel/1"/>
 <author><name>Ada</name><uri>https://www.youtube.com/channel/1</uri></author>
 <entry>
  <id>yt:video:v</id>
  <yt:videoId>v</yt:videoId>
  <title>Video</title>
  <link rel="alternate" href="https://www.youtube.com/watch?v=v"/>
  <published>2026-01-01T10:00:00+00:00</published>
  <media:group>
   <media:title>Video</media:title>
   <media:content url="https://www.youtube.com/v/v?version=3" type="application/x-shockwave-flash"/>
   <media:thumbnail url="https://i.ytimg.com/vi/v/hqdefault.jpg"/>
   <media:description>About</media:description>
  </media:group>
 </entry>
</feed>`);

        expect(feed.items).toEqual([
            {
                id: "yt:video:v",
                url: "https://www.youtube.com/watch?v=v",
                title: "Video",
                image: "https://i.ytimg.com/vi/v/hqdefault.jpg",
                summary: "About",
                publishedAt: new Date("2026-01-01T10:00:00Z"),
            },
        ]);
    });

    it("reads the shape of a WordPress feed", () => {
        const item = readItem(
            `<title>Hi &#8217;there&#8217;</title><link>https://a.com/hi/</link><comments>https://a.com/hi/#comments</comments>
             <dc:creator><![CDATA[Ada]]></dc:creator><pubDate>Thu, 01 Jan 2026 10:00:00 +0000</pubDate>
             <category><![CDATA[News]]></category><guid isPermaLink="false">https://a.com/?p=1</guid>
             <description><![CDATA[Short [&#8230;]]]></description>
             <content:encoded><![CDATA[<p>Long &amp; full</p>]]></content:encoded>`,
            `${contentNs} xmlns:dc="http://purl.org/dc/elements/1.1/"`,
        );

        expect(item).toEqual({
            id: "https://a.com/?p=1",
            url: "https://a.com/hi/",
            commentsUrl: "https://a.com/hi/#comments",
            title: "Hi ’there’",
            summary: "Short […]",
            contentHtml: "<p>Long &amp; full</p>",
            authors: [{ name: "Ada" }],
            categories: ["News"],
            publishedAt: new Date("2026-01-01T10:00:00Z"),
        });
    });

    it("reads the shape of a podcast host feed", () => {
        const feed = read(
            rss(
                `<itunes:author>Host</itunes:author><itunes:explicit>clean</itunes:explicit>
                 <itunes:category text="Arts"><itunes:category text="Books"/></itunes:category><itunes:category/>
                 <itunes:type>Episodic</itunes:type><itunes:owner><itunes:email>o@a.com</itunes:email></itunes:owner>
                 <itunes:complete>yes</itunes:complete><itunes:block>true</itunes:block>
                 <podcast:locked>no</podcast:locked><podcast:guid>g</podcast:guid>
                 <podcast:funding url="https://a.com/g">Give</podcast:funding><podcast:funding>no address</podcast:funding>
                 <itunes:new-feed-url>https://b.com/feed</itunes:new-feed-url><itunes:image href="https://a.com/art.jpg"/>
                 <item><title>E</title><guid isPermaLink="false">ep-1</guid>
                 <enclosure url="https://a.com/1.mp3" length="0" type="audio/mpeg"/>
                 <enclosure url="https://a.com/1.mp3" length="10"/>
                 <media:content url="https://a.com/1.mp3" medium="audio"/>
                 <media:group><media:content url="https://a.com/1.mp4" type="video/mp4" fileSize="5" duration="7"/></media:group>
                 <itunes:duration>1:02:03</itunes:duration><itunes:episode>2</itunes:episode><itunes:season>0</itunes:season>
                 <itunes:episodeType>Bonus</itunes:episodeType><itunes:explicit>true</itunes:explicit><itunes:block>no</itunes:block>
                 <podcast:chapters url="https://a.com/c.json"/>
                 <podcast:transcript url="https://a.com/t.vtt" type="text/vtt" language="en"/><podcast:transcript url="https://a.com/t.srt"/>
                 <itunes:summary>Sum</itunes:summary></item>`,
                `${itunesNs} xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:media="http://search.yahoo.com/mrss/"`,
            ),
        );

        expect(feed.authors).toEqual([{ name: "Host" }]);
        expect(feed.image).toBe("https://a.com/art.jpg");
        expect(feed.podcast).toEqual({
            isExplicit: false,
            categories: [{ name: "Arts", subcategory: "Books" }],
            type: "episodic",
            owner: { email: "o@a.com" },
            isComplete: true,
            isBlocked: false,
            isLocked: false,
            guid: "g",
            newFeedUrl: "https://b.com/feed",
            fundings: [{ url: "https://a.com/g", text: "Give" }],
        });
        expect(feed.items[0]).toEqual({
            id: "ep-1",
            title: "E",
            summary: "Sum",
            attachments: [
                {
                    url: "https://a.com/1.mp3",
                    mimeType: "audio/mpeg",
                    sizeInBytes: 10,
                    durationInSeconds: 3723,
                },
                {
                    url: "https://a.com/1.mp4",
                    mimeType: "video/mp4",
                    sizeInBytes: 5,
                    durationInSeconds: 7,
                },
            ],
            episode: {
                number: 2,
                type: "bonus",
                isExplicit: true,
                isBlocked: false,
                chaptersUrl: "https://a.com/c.json",
                transcripts: [
                    {
                        url: "https://a.com/t.vtt",
                        mimeType: "text/vtt",
                        language: "en",
                    },
                ],
            },
        });
    });

    it.each([
        ["1801", 1801],
        ["30:01", 1801],
        ["90:00", 5400],
        ["1:2:3.5", 3723.5],
        ["about an hour", undefined],
    ])("reads the duration %s", (text, seconds) => {
        const item = readItem(
            `<enclosure url="https://a.com/1.mp3"/><itunes:duration>${text}</itunes:duration>`,
            itunesNs,
        );

        expect(item.attachments![0]!.durationInSeconds).toBe(seconds);
    });

    it("reads Atom links, categories and content", () => {
        const feed = read(
            atom(
                `<title type="html">A &amp;amp; &lt;b&gt;B&lt;/b&gt;</title><subtitle type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml">S <i>t</i></div></subtitle>
                 <link href="/atom.xml" rel="http://www.iana.org/assignments/relation/self"/><link href="/" /><link href="/2" rel="next"/><link href="https://hub.com/" rel="hub"/><link rel="alternate"/>
                 <rights>R</rights><generator>G</generator><logo>/l.png</logo><icon>/i.png</icon><updated>2026-01-01T00:00:00Z</updated>
                 <category term="x" label="X"/><category/><author><name>Ada</name><email>a@a.com</email></author>
                 <entry xml:lang="fr"><title>One</title><summary type="text">&lt;not a tag&gt;</summary>
                 <link href="/1.atom" rel="replies" type="application/atom+xml"/><link href="/1#c" rel="replies" type="text/html"/>
                 <link href="/1.mp3" rel="enclosure" type="audio/mpeg" length="3" title="Audio"/>
                 <content type="xhtml"><xhtml:div xmlns:xhtml="http://www.w3.org/1999/xhtml"><xhtml:b>a</xhtml:b>
<xhtml:i>b</xhtml:i></xhtml:div></content></entry>
                 <entry><id>urn:2</id><content type="text/plain"> t </content></entry>
                 <entry><id>urn:3</id><content type="image/png">AAAA</content></entry>
                 <entry><id>urn:4</id><content type="html" src="https://a.com/x"/><updated>bad</updated></entry>`,
                'xml:lang="en"',
            ),
            "https://a.com/feed",
        );

        expect(feed).toEqual({
            title: "A & B",
            description: "S t",
            url: "https://a.com/",
            feedUrl: "https://a.com/atom.xml",
            nextUrl: "https://a.com/2",
            hubUrls: ["https://hub.com/"],
            language: "en",
            copyright: "R",
            generator: "G",
            image: "https://a.com/l.png",
            icon: "https://a.com/i.png",
            updatedAt: new Date("2026-01-01T00:00:00Z"),
            authors: [{ name: "Ada", email: "a@a.com" }],
            categories: ["x"],
            items: [
                {
                    title: "One",
                    id: "https://a.com/1.mp3",
                    summary: "<not a tag>",
                    commentsUrl: "https://a.com/1#c",
                    language: "fr",
                    contentHtml: "<b>a</b>\n<i>b</i>",
                    attachments: [
                        {
                            url: "https://a.com/1.mp3",
                            mimeType: "audio/mpeg",
                            sizeInBytes: 3,
                            title: "Audio",
                        },
                    ],
                },
                { id: "urn:2", contentText: "t" },
                { id: "urn:3" },
                { id: "urn:4" },
            ],
        });
    });

    it("reads JSON Feed and ignores fields of the wrong type", () => {
        const result = parseFeed({
            url: "https://a.com/feed.json",
            text: `\uFEFF${JSON.stringify({
                version: "https://jsonfeed.org/version/1.1",
                title: 5,
                home_page_url: "/",
                expired: true,
                hubs: [
                    { type: "rssCloud", url: "https://c.com/" },
                    { type: "WebSub", url: "https://h.com/" },
                ],
                authors: [{ url: "mailto:a@a.com", avatar: "/a.png" }, {}],
                items: [
                    { title: "no id" },
                    {
                        id: 7,
                        url: "1",
                        external_url: "javascript:alert(1)",
                        tags: "x",
                        image: "/i.png",
                        date_published: "2026-01-01T00:00:00",
                        date_modified: "2026-01-01T05:30:00+05:30",
                        attachments: [
                            { url: 1 },
                            {
                                url: "/a.mp3",
                                size_in_bytes: -1,
                                duration_in_seconds: "1",
                            },
                        ],
                    },
                ],
            })}`,
        });

        expect(result).toEqual({
            success: true,
            format: "json",
            feed: {
                title: "",
                url: "https://a.com/",
                podcast: { isComplete: true },
                hubUrls: ["https://h.com/"],
                authors: [{ email: "a@a.com", avatar: "https://a.com/a.png" }],
                items: [
                    {
                        id: "7",
                        url: "https://a.com/1",
                        image: "https://a.com/i.png",
                        updatedAt: new Date("2026-01-01T00:00:00Z"),
                        attachments: [{ url: "https://a.com/a.mp3" }],
                    },
                ],
            },
        });
    });
});

describe("parseFeed refusals", () => {
    it.each([
        ["<!doctype html><title>Blog</title>", "html"],
        [
            '<?xml version="1.0"?><!-- x --><!DOCTYPE html PUBLIC "-" "x"><html/>',
            "html",
        ],
        ["<html><body><p>502<br></body></html>", "html"],
        ["<br />\n<b>Warning</b>: x", "html"],
        ["<rss><channel><title>a</channel></rss>", "malformed"],
        [
            `<rss><channel>${"<a>".repeat(600)}${"</a>".repeat(600)}</channel></rss>`,
            "malformed",
        ],
        ['{"version": ', "malformed"],
        ["[1]", "notFeed"],
        ['{"name":"package"}', "notFeed"],
        ["", "notFeed"],
        ["not a feed", "notFeed"],
        ["<urlset><url/></urlset>", "notFeed"],
        ["<rss/>", "notFeed"],
        ['<feed xmlns="http://purl.org/atom/ns#"/>', "notFeed"],
        ["<!-- unclosed", "malformed"],
    ])("refuses %j as %s", (text, reason) => {
        expect(parseFeed(text)).toEqual({ success: false, reason });
    });
});

describe("parseFeed repairs", () => {
    it("trims, removes what XML cannot hold and escapes a bare &", () => {
        const feed = read(
            `\n\n  <?xml version="1.0" encoding="utf-8" ?>\n${rss("<item><title>a\u0001&#8;b&#X41; &amp &bogus; &notit; &c</title></item>")}`,
        );

        expect(feed.items[0]!.title).toBe("abA &amp &bogus; &notit; &c");
    });

    it("leaves CDATA alone and takes out comments and a DOCTYPE", () => {
        const item = read(
            `<!DOCTYPE rss SYSTEM "a>b" [<!-- ] > --> <!ENTITY x "boom">]>${rss("<!-- a -- b --><?pi x?><item><title><![CDATA[a & b <!-- c -->]]></title><description>&x;</description></item>")}`,
        ).items[0]!;

        expect(item).toEqual({
            title: "a & b <!-- c -->",
            contentHtml: "&x;",
        });
    });

    it("never turns an HTML reference into markup", () => {
        const item = readItem("<title>&LT;script&GT;</title>");

        expect(item.title).toBe("<script>");
        expect(
            read(rss("<item><title>&LT;/title&GT;</title></item>")).items[0]!
                .title,
        ).toBe("</title>");
    });

    it("writes markup that was not escaped back as HTML", () => {
        const item = readItem("<description><p>a <b>b</b></p></description>");

        expect(item.contentHtml).toBe("<p>a <b>b</b></p>");
    });

    it("matches a namespace by its address, whatever the prefix", () => {
        const item = readItem(
            '<c:encoded>x</c:encoded><media:thumbnail url="https://a.com/t.png"/><content:encoded xmlns:content="urn:other">no</content:encoded><title xmlns="urn:other">no</title>',
            'xmlns:c="HTTPS://purl.org/rss/1.0/modules/content"',
        );

        expect(item).toEqual({
            contentHtml: "x",
            image: "https://a.com/t.png",
        });
    });

    it("accepts a default namespace on the RSS root", () => {
        const feed = read(
            '<rss xmlns="http://backend.userland.com/rss2"><channel><title>T</title><link xmlns="http://www.w3.org/2005/Atom" rel="self" href="https://a.com/f"/></channel></rss>',
        );

        expect(feed).toEqual({
            title: "T",
            feedUrl: "https://a.com/f",
            items: [],
        });
    });

    it.each([
        ["Thu, 01 Jan 2026 10:00:00 GMT", "2026-01-01T10:00:00.000Z"],
        ["Mon, 01 Jan 2026 10:00:00 UTC", "2026-01-01T10:00:00.000Z"],
        ["Thursday, 1 January 2026 10:00 Z", "2026-01-01T10:00:00.000Z"],
        ["1 Sept 2026 10:00:00 +05:30", "2026-09-01T04:30:00.000Z"],
        ["2026-01-01T10:00:00Z", "2026-01-01T10:00:00.000Z"],
        ["2026-01-01", "2026-01-01T00:00:00.000Z"],
        ["2026-01-01T10:00:00", undefined],
        ["1 Jan 2026 10:00:00", undefined],
        ["Thu, 01 Jan 2026 9:05:00 +0000", "2026-01-01T09:05:00.000Z"],
        ["Thu, 01 Jan 2026 10:00:00 GMT+0530", "2026-01-01T04:30:00.000Z"],
        ["2026-01-01 10:00:00 GMT", "2026-01-01T10:00:00.000Z"],
        ["soon", undefined],
        ["x".repeat(200), undefined],
    ])("reads the date %s", (text, expected) => {
        expect(
            readItem(
                `<pubDate>${text}</pubDate><title>t</title>`,
            ).publishedAt?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        ["a@a.com (Ada)", { name: "Ada", email: "a@a.com" }],
        ["Ada (a@a.com)", { name: "Ada", email: "a@a.com" }],
        ["Ada <a@a.com>", { name: "Ada", email: "a@a.com" }],
        ["a@a.com", { email: "a@a.com" }],
        ["Ada (she)", { name: "Ada (she)" }],
    ])("reads the author %s", (text, author) => {
        const item = readItem(
            `<author>${text.replaceAll("<", "&lt;")}</author>`,
        );

        expect(item.authors).toEqual([author]);
    });
});

describe("parseFeed addresses and identity", () => {
    it("resolves against xml:base, then url, then the channel link", () => {
        const channel =
            '<link>https://c.com/blog/</link><item><link>1</link></item><item xml:base="sub/"><link>2</link></item>';

        expect(read(rss(channel)).items.map((item) => item.url)).toEqual([
            "https://c.com/blog/1",
            "https://c.com/blog/sub/2",
        ]);
        expect(
            read(rss(channel), "https://u.com/f/feed").items.map(
                (item) => item.url,
            ),
        ).toEqual(["https://u.com/f/1", "https://u.com/f/sub/2"]);
    });

    it("resolves the links of an Atom feed against its own link without url", () => {
        const feed = read(
            '<feed xmlns="http://www.w3.org/2005/Atom"><link href="https://a.com/blog/"/><link rel="self" href="atom.xml"/><link rel="next" href="/p2" xml:base="sub/"/><link rel="hub" href="hub" xml:base="h/"/></feed>',
        );

        expect(feed).toMatchObject({
            url: "https://a.com/blog/",
            feedUrl: "https://a.com/blog/atom.xml",
            nextUrl: "https://a.com/p2",
            hubUrls: ["https://a.com/blog/h/hub"],
        });
    });

    it("keeps absolute addresses as written and leaves out other schemes", () => {
        const item = readItem(
            '<link>javascript:alert(1)</link><comments>HTTPS://A.com</comments><guid isPermaLink="false">javascript:x</guid><enclosure url="data:a,b"/><enclosure url="/relative"/>',
        );

        expect(item).toEqual({
            id: "javascript:x",
            commentsUrl: "HTTPS://A.com",
        });
    });

    it("takes the id from guid, then the address, then the first file", () => {
        expect(readItem("<link>https://a.com/1</link>").id).toBe(
            "https://a.com/1",
        );
        expect(readItem('<enclosure url="https://a.com/1.mp3"/>').id).toBe(
            "https://a.com/1.mp3",
        );
        expect(
            readItem('<guid isPermaLink="False">https://a.com/g</guid>'),
        ).toEqual({ id: "https://a.com/g" });
        expect(readItem("<guid>123</guid>")).toEqual({ id: "123" });
        expect(readItem("")).toEqual({});
    });
});

describe("parseFeed fallbacks", () => {
    const media = 'xmlns:media="http://search.yahoo.com/mrss/"';
    const dc = 'xmlns:dc="http://purl.org/dc/elements/1.1/"';

    function readFirst(item: string) {
        return read(
            `<rss ${media} ${dc}><channel><item>${item}</item></channel></rss>`,
        ).items[0];
    }

    it("reads the picture of an RSS 1.0 feed beside its channel", () => {
        const feed = read(
            '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/"><channel rdf:about="x"><title>t</title><image rdf:resource="https://a.com/i.png"/></channel><image rdf:about="https://a.com/i.png"><url>https://a.com/i.png</url></image></rdf:RDF>',
        );

        expect(feed.image).toBe("https://a.com/i.png");
    });

    it("takes a media:content image only when there is no other picture", () => {
        const content =
            '<media:content url="https://a.com/c.jpg" medium="image"/>';

        expect(readFirst(content)).toEqual({ image: "https://a.com/c.jpg" });
        expect(readFirst(`<media:group>${content}</media:group>`)?.image).toBe(
            "https://a.com/c.jpg",
        );
        expect(
            readFirst(
                `${content}<enclosure url="https://a.com/e.jpg" type="image/jpeg"/>`,
            )?.image,
        ).toBe("https://a.com/e.jpg");
        expect(
            readFirst(`${content}<media:thumbnail url="https://a.com/t.jpg"/>`)
                ?.image,
        ).toBe("https://a.com/t.jpg");
    });

    it("takes an image media:content and a thumbnail nested in media", () => {
        const typed =
            '<media:content url="https://a.com/c.jpg" type="IMAGE/jpeg"/>';
        const video =
            '<media:content url="https://a.com/v.mp4" type="video/mp4"><media:thumbnail url="https://a.com/t.jpg"/></media:content>';

        expect(readFirst(typed)).toEqual({ image: "https://a.com/c.jpg" });
        for (const item of [video, `<media:group>${video}</media:group>`]) {
            expect(readFirst(item)?.image).toBe("https://a.com/t.jpg");
        }
        expect(
            readFirst(`${video}<media:thumbnail url="https://a.com/own.jpg"/>`)
                ?.image,
        ).toBe("https://a.com/own.jpg");
        expect(
            read(
                `<feed xmlns="http://www.w3.org/2005/Atom" ${media}><entry>${typed}</entry></feed>`,
            ).items[0]?.image,
        ).toBe("https://a.com/c.jpg");
    });

    it.each([
        "<description><p><b>Hello</b>\n<i>world</i></p></description>",
        "<content:encoded><p><b>Hello</b>\n<i>world</i></p></content:encoded>",
    ])("keeps the line breaks of unescaped HTML in %s", (element) => {
        expect(readFirst(element)?.contentHtml).toBe(
            "<p><b>Hello</b>\n<i>world</i></p>",
        );
    });

    it.each(["XHTML", "application/xhtml+xml"])(
        "keeps the line breaks of %s content",
        (type) => {
            const feed = read(
                `<feed xmlns="http://www.w3.org/2005/Atom"><entry><content type="${type}"><div xmlns="http://www.w3.org/1999/xhtml"><p><b>Hello</b>\n<i>world</i></p></div></content></entry></feed>`,
            );

            expect(feed.items[0]?.contentHtml).toBe(
                "<p><b>Hello</b>\n<i>world</i></p>",
            );
        },
    );

    it("puts itunes:duration on the first attachment that is not a picture", () => {
        const picture =
            '<enclosure url="https://a.com/i.jpg" type="image/jpeg"/>';
        const audio =
            '<enclosure url="https://a.com/1.mp3" type="audio/mpeg"/>';
        const duration = "<itunes:duration>60</itunes:duration>";

        expect(readFirst(`${picture}${audio}${duration}`)?.attachments).toEqual(
            [
                { url: "https://a.com/i.jpg", mimeType: "image/jpeg" },
                {
                    url: "https://a.com/1.mp3",
                    mimeType: "audio/mpeg",
                    durationInSeconds: 60,
                },
            ],
        );
        expect(
            readFirst(`${picture}${duration}`)?.attachments?.[0],
        ).toMatchObject({ durationInSeconds: 60 });
    });

    it("reads atom:author when an RSS item names no other author", () => {
        const atom = 'xmlns:atom="http://www.w3.org/2005/Atom"';
        const author =
            "<atom:author><atom:name>Ann</atom:name><atom:email>ann@a.com</atom:email><atom:uri>https://a.com/ann</atom:uri></atom:author>";
        const readAuthors = (item: string) =>
            read(`<rss ${atom}><channel><item>${item}</item></channel></rss>`)
                .items[0]?.authors;

        expect(readAuthors(author)).toEqual([
            { name: "Ann", email: "ann@a.com", url: "https://a.com/ann" },
        ]);
        expect(readAuthors(`<author>Bo</author>${author}`)).toEqual([
            { name: "Bo" },
        ]);
    });

    it("takes media:description only without a summary or content", () => {
        const about = "<media:description>About</media:description>";

        expect(readFirst(about)).toEqual({ summary: "About" });
        expect(
            readFirst(
                '<media:description type="html">&lt;p&gt;About&lt;/p&gt;</media:description>',
            )?.summary,
        ).toBe("About");
        expect(readFirst(`${about}<description>D</description>`)).toEqual({
            contentHtml: "D",
        });
        for (const own of ["<summary>S</summary>", "<content>C</content>"]) {
            const feed = read(
                `<feed xmlns="http://www.w3.org/2005/Atom" ${media}><entry>${own}${about}</entry></feed>`,
            );

            expect(feed.items[0]?.summary).not.toBe("About");
        }
    });

    it("reads dc:title and dc:description when the plain one is missing", () => {
        const dublin =
            "<dc:title>DC</dc:title><dc:description>DC text</dc:description>";
        const feed = read(`<rss ${dc}><channel>${dublin}</channel></rss>`);

        expect(feed).toMatchObject({ title: "DC", description: "DC text" });
        expect(readFirst(dublin)).toEqual({
            title: "DC",
            contentHtml: "DC text",
        });
        expect(
            readFirst(`<title>T</title><description>D</description>${dublin}`),
        ).toEqual({ title: "T", contentHtml: "D" });
    });

    it.each([
        "2024-01-02 10:00:00 +0530",
        "2024-01-02 10:00:00+05:30",
        "2024-01-02T10:00:00 +05:30",
        "2024-01-02 04:30:00 UTC",
        "2024-01-02 04:30:00Z",
    ])("reads the date %s", (date) => {
        expect(readFirst(`<pubDate>${date}</pubDate>`)?.publishedAt).toEqual(
            new Date("2024-01-02T04:30:00Z"),
        );
    });
});

describe("parseFeed addresses, dates and podcast values", () => {
    const readItems = (channel: string, url?: string) => {
        const text = `<rss><channel>${channel}</channel></rss>`;
        const result = parseFeed(url === undefined ? text : { text, url });

        return result.success ? result.feed.items : undefined;
    };

    it("leaves out a relative address whose base is too long", () => {
        const long = "a".repeat(2000);
        const link = "<link>https://site.com/</link>";

        expect(
            readItems(
                `${link}<item><link>p</link></item>`,
                `https://a.com/feed?t=${long}`,
            ),
        ).toEqual([{}]);
        expect(
            readItems(
                `${link}<item xml:base="https://cdn.com/${long}/"><link>p</link></item>`,
            ),
        ).toEqual([{}]);
    });

    it.each(["2002-10-02T15:00:00+02", "2002-10-02 15:00:00 +02"])(
        "reads an offset of hours alone: %s",
        (date) => {
            expect(
                readItems(`<item><pubDate>${date}</pubDate></item>`),
            ).toEqual([{ publishedAt: new Date("2002-10-02T13:00:00Z") }]);
        },
    );

    it("reads isPermaLink in any case", () => {
        expect(
            readItems(
                '<item><guid isPermalink="false">http://a.com/g</guid></item>',
            ),
        ).toEqual([{ id: "http://a.com/g" }]);
    });

    it("reads every subcategory of a category", () => {
        const result = parseFeed(
            '<rss><channel><itunes:category text="Arts"><itunes:category text="Books"/><itunes:category text="Food"/></itunes:category></channel></rss>',
        );

        expect(result.success && result.feed.podcast?.categories).toEqual([
            { name: "Arts", subcategory: "Books" },
            { name: "Arts", subcategory: "Food" },
        ]);
    });
});
