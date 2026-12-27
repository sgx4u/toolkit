/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "countTrue",
        path: "dist/index.js",
        import: "{ countTrue }",
        limit: "0.05 kB",
        brotli: true,
    },
    {
        name: "parseBoolean",
        path: "dist/index.js",
        import: "{ parseBoolean }",
        limit: "0.93 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "1.43 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
