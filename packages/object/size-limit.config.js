/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "pick",
        path: "dist/index.js",
        import: "{ pick }",
        limit: "0.08 kB",
        brotli: true,
    },
    {
        name: "setPath",
        path: "dist/index.js",
        import: "{ setPath }",
        limit: "0.64 kB",
        brotli: true,
    },
    {
        name: "isEqual",
        path: "dist/index.js",
        import: "{ isEqual }",
        limit: "0.6 kB",
        brotli: true,
    },
    {
        name: "matchesCondition",
        path: "dist/index.js",
        import: "{ matchesCondition }",
        limit: "1.26 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "6.67 kB", brotli: true },
];

export default sizeLimitConfig;
