/** The XML namespaces a feed uses, by the prefix they are read and written with. */
export const namespaces = {
    atom: "http://www.w3.org/2005/Atom",
    content: "http://purl.org/rss/1.0/modules/content/",
    dc: "http://purl.org/dc/elements/1.1/",
    itunes: "http://www.itunes.com/dtds/podcast-1.0.dtd",
    media: "http://search.yahoo.com/mrss/",
    podcast: "https://podcastindex.org/namespace/1.0",
} as const;
