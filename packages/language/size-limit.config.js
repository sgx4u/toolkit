/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "getOrdinal",
        path: "dist/index.js",
        import: "{ getOrdinal }",
        limit: "0.14 kB",
        brotli: true,
    },
    {
        name: "pluralize",
        path: "dist/index.js",
        import: "{ pluralize }",
        limit: "5.65 kB",
        brotli: true,
    },
    {
        name: "findProfanity",
        path: "dist/index.js",
        import: "{ findProfanity }",
        limit: "2.8 kB",
        brotli: true,
    },
    {
        name: "extractKeyPhrases",
        path: "dist/index.js",
        import: "{ extractKeyPhrases }",
        limit: "13.92 kB",
        brotli: true,
    },
    {
        name: "removeStopWords",
        path: "dist/index.js",
        import: "{ removeStopWords }",
        limit: "8.32 kB",
        brotli: true,
    },
    {
        name: "countSyllables",
        path: "dist/index.js",
        import: "{ countSyllables }",
        limit: "31.85 kB",
        brotli: true,
    },
    {
        name: "detectLanguage",
        path: "dist/index.js",
        import: "{ detectLanguage }",
        limit: "352.16 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "410.26 kB", brotli: true },
];

export default sizeLimitConfig;
