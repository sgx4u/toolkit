/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "isBoolean",
        path: "dist/index.js",
        import: "{ isBoolean }",
        limit: "0.5 kB",
        brotli: true,
    },
    {
        name: "not",
        path: "dist/index.js",
        import: "{ not }",
        limit: "0.5 kB",
        brotli: true,
    },
    {
        name: "all",
        path: "dist/index.js",
        import: "{ all }",
        limit: "0.75 kB",
        brotli: true,
    },
    {
        name: "allPass",
        path: "dist/index.js",
        import: "{ allPass }",
        limit: "0.75 kB",
        brotli: true,
    },
    {
        name: "parseBoolean",
        path: "dist/index.js",
        import: "{ parseBoolean }",
        limit: "2.55 kB",
        brotli: true,
    },
    {
        name: "formatBoolean",
        path: "dist/index.js",
        import: "{ formatBoolean }",
        limit: "1.85 kB",
        brotli: true,
    },
    {
        name: "createBoolean",
        path: "dist/index.js",
        import: "{ createBoolean }",
        limit: "4.28 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "4.53 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
