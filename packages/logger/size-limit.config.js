/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "createLogger",
        path: "dist/index.js",
        import: "{ createLogger }",
        limit: "58.64 kB",
        brotli: true,
    },
    {
        name: "formatLogText",
        path: "dist/index.js",
        import: "{ formatLogText }",
        limit: "0.7 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "59.15 kB", brotli: true },
];

export default sizeLimitConfig;
