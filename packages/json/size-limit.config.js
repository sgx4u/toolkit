/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "parseLlmJson",
        path: "dist/index.js",
        import: "{ parseLlmJson }",
        limit: "4.32 kB",
        brotli: true,
    },
    {
        name: "createJsonStream",
        path: "dist/index.js",
        import: "{ createJsonStream }",
        limit: "3.27 kB",
        brotli: true,
    },
    {
        name: "applyJsonPatch",
        path: "dist/index.js",
        import: "{ applyJsonPatch }",
        limit: "0.85 kB",
        brotli: true,
    },
    {
        name: "queryJson",
        path: "dist/index.js",
        import: "{ queryJson }",
        limit: "2.48 kB",
        brotli: true,
    },
    {
        name: "parseJsonc",
        path: "dist/index.js",
        import: "{ parseJsonc }",
        limit: "1.88 kB",
        brotli: true,
    },
    {
        name: "findJsonPointerPosition",
        path: "dist/index.js",
        import: "{ findJsonPointerPosition }",
        limit: "2.02 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "14.79 kB", brotli: true },
];

export default sizeLimitConfig;
