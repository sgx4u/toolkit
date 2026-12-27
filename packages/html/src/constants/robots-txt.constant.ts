/**
 * The most characters of a robots.txt file that are read and written. RFC 9309
 * asks a crawler to read at least 500 KiB.
 */
export const maximumRobotsTxtLength = 512_000;

/** The largest `Crawl-delay`, in seconds, that is read and written. */
export const maximumCrawlDelay = 1_000_000_000;
