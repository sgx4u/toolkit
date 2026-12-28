# @sgx4u/html

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: 34 functions for web pages and the files a site publishes beside them. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - HTML: escape and unescape text, parse HTML into a tree, search it and write it back, clean untrusted HTML by an allowlist, change its addresses, list its links, read its tables, JSON-LD and page details, take its readable text or its main content, give its headings ids, highlight a search in it, shorten it, and link the bare addresses in HTML or plain text.
    - Robots and sitemaps: `parseRobotsTxt`, `getRobotsTxtGroup`, `isAllowedByRobotsTxt` and `formatRobotsTxt` read, check and write `robots.txt` files as RFC 9309 describes them. `parseSitemap`, `formatSitemap`, `formatSitemapIndex` and `splitSitemapUrls` read and write sitemaps and sitemap indexes.
    - Feeds: `parseFeed` reads RSS 0.9x, 1.0 and 2.0, Atom 1.0 and JSON Feed into one shape, and `formatRssFeed`, `formatAtomFeed` and `formatJsonFeed` write it, podcast fields included.
