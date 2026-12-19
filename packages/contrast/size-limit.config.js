/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "parseColor",
        path: "dist/index.js",
        import: "{ parseColor }",
        limit: "2.6 kB",
        brotli: true,
    },
    {
        name: "getContrastRatio",
        path: "dist/index.js",
        import: "{ getContrastRatio }",
        limit: "2.85 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "3.7 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
