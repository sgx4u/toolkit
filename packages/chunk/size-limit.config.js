/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "estimateTokenCount",
        path: "dist/index.js",
        import: "{ estimateTokenCount }",
        limit: "0.08 kB",
        brotli: true,
    },
    {
        name: "chunkText",
        path: "dist/index.js",
        import: "{ chunkText }",
        limit: "1.31 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "3.03 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
