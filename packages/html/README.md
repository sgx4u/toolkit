<div align="center">
<h1 align="center">⚙️ @sgx4u/html ⚙️</h1>

<h3 align="center">Parses, cleans, searches, shortens and writes HTML, reads page details, and works with robots.txt, sitemaps, RSS, Atom and JSON Feed.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/html` works with web pages and with the files a site publishes beside them. Use it to show HTML you did not write, to read what a page says, to build a crawler or a feed reader, and to publish your own `robots.txt`, sitemap or feed. It works on text you give it: it never fetches or decompresses anything.

- [HTML](#html): escape, parse, search, clean and shorten HTML, read its text, links, tables and page details, and turn plain text into HTML with links.
- [Robots and sitemaps](#robots-and-sitemaps): read, check and write `robots.txt` files and sitemaps.
- [Feeds](#feeds): read RSS, Atom and JSON Feed into one shape and write all three, podcasts included.

The [conventions](#conventions) hold for all of them.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/html       # pnpm
npm install @sgx4u/html    # npm
yarn add @sgx4u/html       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`). Every function is a named export of one entry point, so a bundler keeps only the ones you import. The only dependencies are other `@sgx4u` packages.

<br />

<h2 id="html">HTML</h2>

Escape and unescape the five markup characters or every character reference of the HTML standard. Parse HTML into a tree, search it and write it back. Clean untrusted HTML by an allowlist, change its addresses, list its links, read its tables and JSON-LD, give its headings ids, highlight a search in it, link its bare addresses, shorten it, and take its readable text and page details. Turn plain text into HTML with links.

<h3 id="html-usage">💡 Usage</h3>

```ts
import {
    addHtmlHeadingIds,
    escapeHtml,
    escapeHtmlEntities,
    extractHtmlLinks,
    extractHtmlMetadata,
    extractHtmlTables,
    extractJsonLd,
    extractMainHtml,
    findHtmlElements,
    highlightHtml,
    joinClassNames,
    linkifyHtml,
    linkifyText,
    parseHtml,
    replaceHtmlUrls,
    sanitizeHtml,
    stringifyHtml,
    stripHtml,
    truncateHtml,
    unescapeHtml,
    unescapeHtmlEntities,
} from "@sgx4u/html";

escapeHtml("Fish & <chips>");
// "Fish &amp; &lt;chips&gt;"

unescapeHtml("&lt;b&gt;");
// "<b>"

escapeHtmlEntities("café");
// "caf&eacute;"

unescapeHtmlEntities("&eacute; &#x3C;");
// "é <"

sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script></p>');
// "<p>Hi</p>"

sanitizeHtml({ html: "<p>a <b>b</b></p>", allowedTags: ["b"] });
// "a <b>b</b>"

stripHtml("<h1>Hi</h1><p>Fish &amp; <b>chips</b></p>");
// "Hi\nFish & chips"

stripHtml({
    html: '<a href="https://a.com/r">Reset password</a>',
    includeLinks: true,
});
// "Reset password (https://a.com/r)"

const nodes = parseHtml('<p>Read <a href="/a">this</a></p>');
for (const link of findHtmlElements({ nodes, selector: "a[href]" }) ?? []) {
    link.attributes.rel = "nofollow";
}
stringifyHtml(nodes);
// '<p>Read <a href="/a" rel="nofollow">this</a></p>'

linkifyText("Docs: https://example.com.");
// 'Docs: <a href="https://example.com">https://example.com</a>.'

truncateHtml({ html: "<p>Fish <b>and chips</b></p>", maximumLength: 9 });
// "<p>Fish <b>and…</b></p>"

extractHtmlMetadata("<title>Docs</title>");
// { title: "Docs" }

extractMainHtml("<nav>Menu</nav><main><p>Text.</p></main>");
// "<main><p>Text.</p></main>"

replaceHtmlUrls({
    html: '<a href="/a">A</a>',
    replace: ({ url }) => new URL(url, "https://example.com").href,
});
// '<a href="https://example.com/a">A</a>'

extractHtmlLinks('<a href="/a" rel="nofollow">Read <b>more</b></a>');
// [{ url: "/a", text: "Read more", rel: ["nofollow"] }]

extractHtmlTables("<table><tr><th>Item<th>Price<tr><td>Tea<td>2</table>");
// [{ header: ["Item", "Price"], rows: [["Tea", "2"]] }]

addHtmlHeadingIds("<h2>Set up</h2>").html;
// '<h2 id="set-up">Set up</h2>'

highlightHtml({ html: '<a href="/fox">Red fox</a>', query: "fox" });
// '<a href="/fox">Red <mark>fox</mark></a>'

extractJsonLd(
    '<script type="application/ld+json">{"@type":"Product"}</script>',
);
// [{ "@type": "Product" }]

linkifyHtml("<p>See www.a.com.</p>");
// '<p>See <a href="https://www.a.com">www.a.com</a>.</p>'

joinClassNames("button", { active: true, disabled: false });
// "button active"
```

<h3 id="html-conventions">📏 Good to know</h3>

- **Nothing throws.** Only an error of your own `replace` comes out of `replaceHtmlUrls`.
- **Two sizes.** `escapeHtml` and `unescapeHtml` know five characters and are very small. The `Entities` pair, `parseHtml` and the functions that read HTML carry the table of 2,125 names of the HTML standard.
- **Escaping is not cleaning.** Escape text you want to show. Use `sanitizeHtml` for someone else's HTML you want to render.
- **A tolerant parser.** Every function that reads HTML takes any text. It is not the full tree construction of a browser.
- **Argument shape.** `escapeHtmlEntities`, `unescapeHtmlEntities`, `sanitizeHtml`, `linkifyText`, `linkifyHtml`, `extractHtmlLinks`, `extractHtmlMetadata` and `stripHtml` take the bare text or one flat object. `findHtmlElements`, `highlightHtml`, `replaceHtmlUrls` and `truncateHtml` take one flat object.

<h3 id="html-sanitizing">🛡️ What `sanitizeHtml` keeps</h3>

- **Elements:** `a abbr b blockquote br caption cite code dd del dfn div dl dt em figcaption figure h1` to `h6`, `hr i img ins kbd li mark ol p pre q s samp small span strong sub sup table tbody td tfoot th thead time tr u ul`.
- **Attributes:** `title`, `lang` and `dir` everywhere; `href` on `a`; `src`, `alt`, `width` and `height` on `img`; `start` on `ol`; `colspan`, `rowspan` and `scope` on cells; `datetime` on `time`; `cite` on quotes.
- **Addresses:** `http`, `https`, `mailto`, `tel` and relative ones.
- **Never:** `script`, `style`, `iframe`, `object`, `embed`, `applet`, `frame`, `frameset`, `svg`, `math`, `template`, `noscript`, `xmp`, `plaintext`, `noembed`, `noframes`, `base`, `meta`, `link`, event attributes, `style`, `srcdoc`, and `javascript:` or `vbscript:` addresses.

Forms and `id` or `name` can be listed, at your own risk: a form from a stranger can ask for a password, and an `id` or `name` can shadow a property of your page. There is no size limit on the input, so set one. Report a way around the allowlist as [SECURITY.md](https://github.com/sgx4u/toolkit/blob/production/SECURITY.md) describes.

<br />

<h2 id="robots-and-sitemaps">Robots and sitemaps</h2>

Read, check and write the two kinds of file a site and a crawler exchange: `robots.txt`, as [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) describes it, and [sitemaps](https://www.sitemaps.org/protocol.html). A crawler asks whether it may fetch a URL and finds the pages of a site; a site writes its own two files.

<h3 id="robots-and-sitemaps-usage">💡 Usage</h3>

A crawler reads the robots.txt of a site before it fetches a page:

```ts
import { isAllowedByRobotsTxt, parseRobotsTxt } from "@sgx4u/html";

const robotsTxt = parseRobotsTxt("User-agent: *\nDisallow: /admin\n");

isAllowedByRobotsTxt({
    robotsTxt,
    url: "https://a.com/admin/users",
    userAgent: "ExampleBot",
});
// false
```

A site writes its own two files:

```ts
import { formatRobotsTxt, formatSitemap } from "@sgx4u/html";

formatRobotsTxt({
    groups: [
        { userAgents: ["*"], rules: [{ type: "disallow", path: "/admin" }] },
    ],
    sitemaps: ["https://a.com/sitemap.xml"],
});
// "User-agent: *\nDisallow: /admin\n\nSitemap: https://a.com/sitemap.xml\n"

formatSitemap([{ url: "https://a.com/", lastModified: "2026-12-01" }]);
// '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://a.com/</loc><lastmod>2026-12-01</lastmod></url>\n</urlset>\n'
```

<h3 id="robots-and-sitemaps-conventions">📏 Good to know</h3>

- **Reading `robots.txt` never fails.** Every line it understands counts, and the rest is skipped.
- **A sitemap is read or it is `undefined`.** The result says whether it is a `sitemap` or a `sitemapIndex`. An entry without an absolute `http` or `https` URL is skipped.
- **Writers give what the readers read back.** For anything invalid or over a limit they throw a `RangeError` that names the entry.
- **One crawler name.** `userAgent` is the product token, such as `Googlebot`, or `*`, never the whole `User-Agent` header, which is a `RangeError`.
- **The server's answer is yours to handle.** For a 4xx status, parse `""`: everything is allowed. For a 5xx status or a network error, treat every URL of the site as disallowed.
- **Use the right file.** Unzip a `.xml.gz` sitemap before you read it, and use the `robots.txt` of the URL's own origin.

<br />

<h2 id="feeds">Feeds</h2>

Read the web feeds that sites, podcasts and video channels publish, and write your own. RSS 0.9x, 1.0 and 2.0, Atom 1.0 and JSON Feed 1.0 and 1.1 are all read into one shape, `FeedType`, and that shape is written as RSS 2.0, Atom 1.0 or JSON Feed 1.1. The bytes of a feed are not decoded and its HTML is not sanitized.

<h3 id="feeds-usage">💡 Usage</h3>

```ts
import { formatRssFeed, parseFeed } from "@sgx4u/html";

parseFeed(
    '<rss version="2.0"><channel><title>News</title><link>https://a.com/</link><item><title>R&D&nbsp;day</title><guid>https://a.com/1</guid></item></channel></rss>',
);
// { success: true, format: "rss", feed: { title: "News", url: "https://a.com/",
//   items: [{ id: "https://a.com/1", url: "https://a.com/1", title: "R&D\u00A0day" }] } }

parseFeed("<!doctype html><title>Blog</title>");
// { success: false, reason: "html" }

formatRssFeed({ title: "A & B", url: "https://a.com/", items: [] });
// <?xml version="1.0" encoding="UTF-8"?>
// <rss version="2.0">
//   <channel>
//     <title>A &amp; B</title>
//     <link>https://a.com/</link>
//     <description>A &amp; B</description>
//   </channel>
// </rss>
```

Pass the address of the feed as `url`, so that its relative addresses resolve: `parseFeed({ text, url })`. For `"html"`, the page may name its feed: `extractHtmlMetadata` returns it in `feeds`. A feed that is not UTF-8 is decoded first, with `decodeText` of `@sgx4u/string`.

<h3 id="feeds-conventions">📏 Good to know</h3>

- **Reading repairs.** Common faults, such as `&nbsp;` or a bare `&`, are repaired. One bad field is left out and the item stays. Nothing throws.
- **Missing means absent.** An optional field that the feed does not have is left out, as are empty lists. `title` and `items` are always there.
- **Plain text, except `contentHtml`.** `contentHtml` is what the feed holds. It is **not sanitized**: pass it to `sanitizeHtml` before you show it.
- **Addresses are `http` or `https`.** Others, such as `javascript:`, are left out when reading and are a `RangeError` when writing. Links inside HTML are not changed.
- **Written addresses hold no spaces.** The writers percent-encode spaces and control characters, so `https://a.com/My Episode.mp3` is written as `https://a.com/My%20Episode.mp3`. Spaces at the end are dropped, and everything else in an address is kept.
- **Writing is strict.** A required value with no honest fallback is a `RangeError` that names it. The current time is never used.
- **Atom ids are IRIs.** Atom requires an absolute IRI, so an id such as `123` is a `RangeError` there. Turn it into a URL or a `urn:` first.
- **Limit the download.** There is no size limit on the text. XML nested deeper than 500 elements is refused.

<h3 id="feeds-round-trip">🔁 Writing and reading back</h3>

What a writer's format holds is read back equal, with these exceptions:

- A fallback that a writer filled in, such as a description, id or author, is read back as a value.
- An address with spaces is read back percent-encoded.
- RSS reads the first author with an email before all others.
- Attachments of one item with the same address are read back as one, which keeps the first value of each field.
- JSON Feed has no email field: the email of an author who also has a `url` is not written.
- RSS holds one description. An item with only a `summary` or only `contentText` is read back with `contentHtml`.
- RSS keeps no milliseconds in `pubDate` and `lastBuildDate`, and an item with only `updatedAt` is read back with `publishedAt`.
- RSS descriptions and summaries lose repeated spaces and empty lines, a non-breaking space or a tab in them becomes a plain space, and RSS and Atom lose the space around a text.
- An RSS title that holds a reference written out, such as `&amp;`, is decoded.
- An item with an image attachment and no `image` is read back with `image` set.
- RSS holds one duration for each item: that of the first attachment that is not a picture, or of the first when all are.
- A `sizeInBytes` of `0` is not read back: RSS writes `0` for a size that is not known.

<br />

<h2 id="conventions">📏 Conventions</h2>

- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.
- **Nothing is mutated.** No function changes its input, and every list or object it makes is a separate one, except that `extractJsonLd` gives the objects of a graph one outer `@context`.
- **Reading is tolerant, writing is strict.** A function that reads HTML, `robots.txt`, a sitemap or a feed takes any text and does not throw. A function that writes one of these files throws a `RangeError` that names the value it cannot write.
- **Nothing is fetched or decompressed.** You give the text.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/FUNCTIONS.md) lists all 34 in one table; `pnpm functions` writes it and these lines.

<h3 id="html-functions">HTML</h3>

<h4 id="html-escape">Five characters</h4>

Escape and unescape `&`, `<`, `>`, `"` and `'`.

- [`escapeHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/escape-html/escape-html.ts) — Escapes the five ASCII characters that start HTML markup.
- [`unescapeHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/unescape-html/unescape-html.ts) — Reverses `escapeHtml` and decodes numeric character references.

<h4 id="html-entities">Every reference</h4>

Use the full table of HTML names, or the XML or HTML 4 one.

- [`escapeHtmlEntities`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/escape-html-entities/escape-html-entities.ts) — Escapes characters that HTML or XML would treat as markup.
- [`unescapeHtmlEntities`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/unescape-html-entities/unescape-html-entities.ts) — Decodes HTML character references in the text.

<h4 id="html-read-and-clean">Read and clean HTML</h4>

Parse HTML, search it, write it back, keep the safe part of it, change its addresses, list its links, read its tables, add ids to its headings, highlight a search, link bare addresses, read JSON-LD, shorten it, take its text, or take the article of a page.

- [`parseHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/parse-html/parse-html.ts) — Parses HTML into a tree of elements, text and comments.
- [`findHtmlElements`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/find-html-elements/find-html-elements.ts) — Finds the elements of a parsed tree that a CSS selector matches.
- [`stringifyHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/stringify-html/stringify-html.ts) — Writes a parsed tree back as HTML.
- [`sanitizeHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/sanitize-html/sanitize-html.ts) — Removes everything but an allowlist from untrusted HTML.
- [`stripHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/strip-html/strip-html.ts) — Returns the readable text of HTML.
- [`replaceHtmlUrls`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/replace-html-urls/replace-html-urls.ts) — Passes every address in HTML to a function and writes back the ones it changes.
- [`getUrlScheme`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/get-url-scheme/get-url-scheme.ts) — Returns the scheme of an address in lowercase, such as `"https"`, as a browser reads it.
- [`extractHtmlLinks`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/extract-html-links/extract-html-links.ts) — Returns the links of HTML with their text, as a crawler or a link checker needs them.
- [`extractHtmlTables`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/extract-html-tables/extract-html-tables.ts) — Returns each table of HTML as a grid of cell text.
- [`addHtmlHeadingIds`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/add-html-heading-ids/add-html-heading-ids.ts) — Gives every `h1` to `h6` of HTML an `id` and lists the headings, as a table of contents needs them.
- [`highlightHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/highlight-html/highlight-html.ts) — Wraps the matches of a search in the visible text of HTML with `<mark>`, and leaves tags and attributes as they are.
- [`linkifyHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/linkify-html/linkify-html.ts) — Turns the bare web and email addresses in the text of HTML into links.
- [`extractJsonLd`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/extract-json-ld/extract-json-ld.ts) — Returns every JSON-LD object of a page as one flat list.
- [`truncateHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/truncate-html/truncate-html.ts) — Shortens the visible text of HTML and keeps its formatting.
- [`extractHtmlMetadata`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/extract-html-metadata/extract-html-metadata.ts) — Reads the title, description, picture and other page details of HTML, as a link preview needs them.
- [`extractMainHtml`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/extract-main-html/extract-main-html.ts) — Returns the main content of a web page: the article without the menus, sidebars, comments and forms around it.

<h4 id="html-text">Plain text to HTML</h4>

Show what a person typed, with its addresses as links, and join class names.

- [`joinClassNames`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/join-class-names/join-class-names.ts) — Joins the class names that are on into the text of a `class` attribute.
- [`linkifyText`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/linkify-text/linkify-text.ts) — Turns plain text into safe HTML with its web and email addresses as links.

<h3 id="robots-and-sitemaps-functions">Robots and sitemaps</h3>

<h4 id="robots-and-sitemaps-robots-txt">robots.txt</h4>

Read the rules of a site, ask whether a crawler may fetch a URL, and write your own.

- [`parseRobotsTxt`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/parse-robots-txt/parse-robots-txt.ts) — Reads the text of a robots.txt file into its groups of rules and its sitemaps, as RFC 9309 describes it.
- [`isAllowedByRobotsTxt`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/is-allowed-by-robots-txt/is-allowed-by-robots-txt.ts) — Says whether a robots.txt file lets a crawler fetch a URL, by the rules of RFC 9309.
- [`getRobotsTxtGroup`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/get-robots-txt-group/get-robots-txt-group.ts) — Gives the group of a robots.txt file that a crawler must obey, with all its groups merged into one.
- [`formatRobotsTxt`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-robots-txt/format-robots-txt.ts) — Writes a robots.txt file that `parseRobotsTxt` reads back.

<h4 id="robots-and-sitemaps-sitemaps">Sitemaps</h4>

Read the pages a site lists, and write a sitemap or an index of several.

- [`parseSitemap`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/parse-sitemap/parse-sitemap.ts) — Reads a sitemap or a sitemap index, in XML or as plain text with one URL on each line.
- [`formatSitemap`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-sitemap/format-sitemap.ts) — Writes a sitemap of pages, in the XML of the sitemap protocol.
- [`formatSitemapIndex`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-sitemap-index/format-sitemap-index.ts) — Writes a sitemap index, which lists the sitemaps of a site that has more than one.
- [`splitSitemapUrls`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/split-sitemap-urls/split-sitemap-urls.ts) — Splits the pages of a large site into lists that each fit in one sitemap.

<h3 id="feeds-functions">Feeds</h3>

Read any common feed, or write one object in all three formats.

- [`parseFeed`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/parse-feed/parse-feed.ts) — Reads an RSS, Atom or JSON Feed text into one shape, or says why it cannot.
- [`formatRssFeed`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-rss-feed/format-rss-feed.ts) — Writes a feed as RSS 2.0, with the podcast tags when the feed has `podcast`.
- [`formatAtomFeed`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-atom-feed/format-atom-feed.ts) — Writes a feed as Atom 1.0.
- [`formatJsonFeed`](https://github.com/sgx4u/toolkit/blob/release/html/v1/packages/html/src/format-json-feed/format-json-feed.ts) — Writes a feed as JSON Feed 1.1, indented by two spaces.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
