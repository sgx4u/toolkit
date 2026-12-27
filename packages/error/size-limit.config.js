/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "getErrorMessage",
        path: "dist/index.js",
        import: "{ getErrorMessage }",
        limit: "1.66 kB",
        brotli: true,
    },
    {
        name: "attempt",
        path: "dist/index.js",
        import: "{ attempt }",
        limit: "1.77 kB",
        brotli: true,
    },
    {
        name: "serializeError",
        path: "dist/index.js",
        import: "{ serializeError }",
        limit: "1.79 kB",
        brotli: true,
    },
    {
        name: "createErrorClass",
        path: "dist/index.js",
        import: "{ createErrorClass }",
        limit: "0.24 kB",
        brotli: true,
    },
    {
        name: "invariant",
        path: "dist/index.js",
        import: "{ invariant }",
        limit: "0.04 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "3.15 kB", brotli: true },
];

export default sizeLimitConfig;
