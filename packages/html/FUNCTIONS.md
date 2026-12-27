# Function reference

Every function `@sgx4u/html` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                             | What it does                                                                                                         |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| [`addHtmlHeadingIds`](./src/add-html-heading-ids/add-html-heading-ids.ts)            | Gives every `h1` to `h6` of HTML an `id` and lists the headings, as a table of contents needs them.                  |
| [`escapeHtml`](./src/escape-html/escape-html.ts)                                     | Escapes the five ASCII characters that start HTML markup.                                                            |
| [`escapeHtmlEntities`](./src/escape-html-entities/escape-html-entities.ts)           | Escapes characters that HTML or XML would treat as markup.                                                           |
| [`extractHtmlLinks`](./src/extract-html-links/extract-html-links.ts)                 | Returns the links of HTML with their text, as a crawler or a link checker needs them.                                |
| [`extractHtmlMetadata`](./src/extract-html-metadata/extract-html-metadata.ts)        | Reads the title, description, picture and other page details of HTML, as a link preview needs them.                  |
| [`extractHtmlTables`](./src/extract-html-tables/extract-html-tables.ts)              | Returns each table of HTML as a grid of cell text.                                                                   |
| [`extractJsonLd`](./src/extract-json-ld/extract-json-ld.ts)                          | Returns every JSON-LD object of a page as one flat list.                                                             |
| [`extractMainHtml`](./src/extract-main-html/extract-main-html.ts)                    | Returns the main content of a web page: the article without the menus, sidebars, comments and forms around it.       |
| [`findHtmlElements`](./src/find-html-elements/find-html-elements.ts)                 | Finds the elements of a parsed tree that a CSS selector matches.                                                     |
| [`formatAtomFeed`](./src/format-atom-feed/format-atom-feed.ts)                       | Writes a feed as Atom 1.0.                                                                                           |
| [`formatJsonFeed`](./src/format-json-feed/format-json-feed.ts)                       | Writes a feed as JSON Feed 1.1, indented by two spaces.                                                              |
| [`formatRobotsTxt`](./src/format-robots-txt/format-robots-txt.ts)                    | Writes a robots.txt file that `parseRobotsTxt` reads back.                                                           |
| [`formatRssFeed`](./src/format-rss-feed/format-rss-feed.ts)                          | Writes a feed as RSS 2.0, with the podcast tags when the feed has `podcast`.                                         |
| [`formatSitemap`](./src/format-sitemap/format-sitemap.ts)                            | Writes a sitemap of pages, in the XML of the sitemap protocol.                                                       |
| [`formatSitemapIndex`](./src/format-sitemap-index/format-sitemap-index.ts)           | Writes a sitemap index, which lists the sitemaps of a site that has more than one.                                   |
| [`getRobotsTxtGroup`](./src/get-robots-txt-group/get-robots-txt-group.ts)            | Gives the group of a robots.txt file that a crawler must obey, with all its groups merged into one.                  |
| [`getUrlScheme`](./src/get-url-scheme/get-url-scheme.ts)                             | Returns the scheme of an address in lowercase, such as `"https"`, as a browser reads it.                             |
| [`highlightHtml`](./src/highlight-html/highlight-html.ts)                            | Wraps the matches of a search in the visible text of HTML with `<mark>`, and leaves tags and attributes as they are. |
| [`isAllowedByRobotsTxt`](./src/is-allowed-by-robots-txt/is-allowed-by-robots-txt.ts) | Says whether a robots.txt file lets a crawler fetch a URL, by the rules of RFC 9309.                                 |
| [`joinClassNames`](./src/join-class-names/join-class-names.ts)                       | Joins the class names that are on into the text of a `class` attribute.                                              |
| [`linkifyHtml`](./src/linkify-html/linkify-html.ts)                                  | Turns the bare web and email addresses in the text of HTML into links.                                               |
| [`linkifyText`](./src/linkify-text/linkify-text.ts)                                  | Turns plain text into safe HTML with its web and email addresses as links.                                           |
| [`parseFeed`](./src/parse-feed/parse-feed.ts)                                        | Reads an RSS, Atom or JSON Feed text into one shape, or says why it cannot.                                          |
| [`parseHtml`](./src/parse-html/parse-html.ts)                                        | Parses HTML into a tree of elements, text and comments.                                                              |
| [`parseRobotsTxt`](./src/parse-robots-txt/parse-robots-txt.ts)                       | Reads the text of a robots.txt file into its groups of rules and its sitemaps, as RFC 9309 describes it.             |
| [`parseSitemap`](./src/parse-sitemap/parse-sitemap.ts)                               | Reads a sitemap or a sitemap index, in XML or as plain text with one URL on each line.                               |
| [`replaceHtmlUrls`](./src/replace-html-urls/replace-html-urls.ts)                    | Passes every address in HTML to a function and writes back the ones it changes.                                      |
| [`sanitizeHtml`](./src/sanitize-html/sanitize-html.ts)                               | Removes everything but an allowlist from untrusted HTML.                                                             |
| [`splitSitemapUrls`](./src/split-sitemap-urls/split-sitemap-urls.ts)                 | Splits the pages of a large site into lists that each fit in one sitemap.                                            |
| [`stringifyHtml`](./src/stringify-html/stringify-html.ts)                            | Writes a parsed tree back as HTML.                                                                                   |
| [`stripHtml`](./src/strip-html/strip-html.ts)                                        | Returns the readable text of HTML.                                                                                   |
| [`truncateHtml`](./src/truncate-html/truncate-html.ts)                               | Shortens the visible text of HTML and keeps its formatting.                                                          |
| [`unescapeHtml`](./src/unescape-html/unescape-html.ts)                               | Reverses `escapeHtml` and decodes numeric character references.                                                      |
| [`unescapeHtmlEntities`](./src/unescape-html-entities/unescape-html-entities.ts)     | Decodes HTML character references in the text.                                                                       |
