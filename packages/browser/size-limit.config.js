/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "listenForShortcuts",
        path: "dist/index.js",
        import: "{ listenForShortcuts }",
        limit: "1.88 kB",
        brotli: true,
    },
    {
        name: "matchesShortcut",
        path: "dist/index.js",
        import: "{ matchesShortcut }",
        limit: "1.13 kB",
        brotli: true,
    },
    {
        name: "formatShortcut",
        path: "dist/index.js",
        import: "{ formatShortcut }",
        limit: "0.9 kB",
        brotli: true,
    },
    {
        name: "parseShortcut",
        path: "dist/index.js",
        import: "{ parseShortcut }",
        limit: "0.47 kB",
        brotli: true,
    },
    {
        name: "saveFile",
        path: "dist/index.js",
        import: "{ saveFile }",
        limit: "0.17 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "2.38 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
