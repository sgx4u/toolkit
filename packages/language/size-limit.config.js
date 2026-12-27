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
        limit: "5.63 kB",
        brotli: true,
    },
    {
        name: "findProfanity",
        path: "dist/index.js",
        import: "{ findProfanity }",
        limit: "2.77 kB",
        brotli: true,
    },
    {
        name: "extractKeyPhrases",
        path: "dist/index.js",
        import: "{ extractKeyPhrases }",
        limit: "13.93 kB",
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
        limit: "351.83 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "410.23 kB", brotli: true },
];

export default sizeLimitConfig;
