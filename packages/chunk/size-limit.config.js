/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "estimateTokenCount",
        path: "dist/index.js",
        import: "{ estimateTokenCount }",
        limit: "0.55 kB",
        brotli: true,
    },
    {
        name: "chunkText",
        path: "dist/index.js",
        import: "{ chunkText }",
        limit: "2.20 kB",
        brotli: true,
    },
    {
        name: "chunkMarkdown",
        path: "dist/index.js",
        import: "{ chunkMarkdown }",
        limit: "5.20 kB",
        brotli: true,
    },
    {
        name: "truncateMarkdownToTokens",
        path: "dist/index.js",
        import: "{ truncateMarkdownToTokens }",
        limit: "3.90 kB",
        brotli: true,
    },
    {
        name: "createChunker",
        path: "dist/index.js",
        import: "{ createChunker }",
        limit: "6.52 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "6.60 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
