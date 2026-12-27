/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "rankTexts",
        path: "dist/index.js",
        import: "{ rankTexts }",
        limit: "1.03 kB",
        brotli: true,
    },
    {
        name: "findFuzzyMatches",
        path: "dist/index.js",
        import: "{ findFuzzyMatches }",
        limit: "1.89 kB",
        brotli: true,
    },
    {
        name: "fuseRankings",
        path: "dist/index.js",
        import: "{ fuseRankings }",
        limit: "0.4 kB",
        brotli: true,
    },
    {
        name: "searchItems",
        path: "dist/index.js",
        import: "{ searchItems }",
        limit: "2.65 kB",
        brotli: true,
    },
    {
        name: "matchesSearchQuery",
        path: "dist/index.js",
        import: "{ matchesSearchQuery }",
        limit: "1.03 kB",
        brotli: true,
    },
    {
        name: "findQuote",
        path: "dist/index.js",
        import: "{ findQuote }",
        limit: "2.15 kB",
        brotli: true,
    },
    {
        name: "getFacets",
        path: "dist/index.js",
        import: "{ getFacets }",
        limit: "0.48 kB",
        brotli: true,
    },
    {
        name: "getRankingQuality",
        path: "dist/index.js",
        import: "{ getRankingQuality }",
        limit: "0.4 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "7.57 kB", brotli: true },
];

export default sizeLimitConfig;
