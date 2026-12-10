/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "parseColor",
        path: "dist/index.js",
        import: "{ parseColor }",
        limit: "2.85 kB",
        brotli: true,
    },
    {
        name: "getRelativeLuminance",
        path: "dist/index.js",
        import: "{ getRelativeLuminance }",
        limit: "3.15 kB",
        brotli: true,
    },
    {
        name: "getContrastRatio",
        path: "dist/index.js",
        import: "{ getContrastRatio }",
        limit: "3.3 kB",
        brotli: true,
    },
    {
        name: "meetsWcagContrast",
        path: "dist/index.js",
        import: "{ meetsWcagContrast }",
        limit: "3.47 kB",
        brotli: true,
    },
    {
        name: "getWcagContrastLevel",
        path: "dist/index.js",
        import: "{ getWcagContrastLevel }",
        limit: "3.45 kB",
        brotli: true,
    },
    {
        name: "getNearestPassingColor",
        path: "dist/index.js",
        import: "{ getNearestPassingColor }",
        limit: "4.5 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "4.7 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
