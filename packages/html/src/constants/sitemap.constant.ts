/** The most entries one sitemap or sitemap index may list. */
export const maximumSitemapEntries = 50_000;

/** The largest sitemap, in bytes when written and characters when read. */
export const maximumSitemapBytes = 52_428_800;

/** A written URL must be shorter than this many characters. */
export const sitemapUrlLengthLimit = 2048;

/** The values the protocol gives `changefreq`. */
export const sitemapChangeFrequencies = [
    "always",
    "hourly",
    "daily",
    "weekly",
    "monthly",
    "yearly",
    "never",
] as const;
