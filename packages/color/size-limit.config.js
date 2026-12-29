/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "parseColor",
        path: "dist/index.js",
        import: "{ parseColor }",
        limit: "2.72 kB",
        brotli: true,
    },
    {
        name: "formatColor",
        path: "dist/index.js",
        import: "{ formatColor }",
        limit: "3.4 kB",
        brotli: true,
    },
    {
        name: "findConfusableColors",
        path: "dist/index.js",
        import: "{ findConfusableColors }",
        limit: "4.67 kB",
        brotli: true,
    },
    {
        name: "convertColor",
        path: "dist/index.js",
        import: "{ convertColor }",
        limit: "3.59 kB",
        brotli: true,
    },
    {
        name: "mixColors",
        path: "dist/index.js",
        import: "{ mixColors }",
        limit: "3.76 kB",
        brotli: true,
    },
    {
        name: "createShades",
        path: "dist/index.js",
        import: "{ createShades }",
        limit: "3.53 kB",
        brotli: true,
    },
    {
        name: "getColorName",
        path: "dist/index.js",
        import: "{ getColorName }",
        limit: "3.94 kB",
        brotli: true,
    },
    {
        name: "getDominantColors",
        path: "dist/index.js",
        import: "{ getDominantColors }",
        limit: "0.76 kB",
        brotli: true,
    },
    {
        name: "createColorFromValues",
        path: "dist/index.js",
        import: "{ createColorFromValues }",
        limit: "1.39 kB",
        brotli: true,
    },
    {
        name: "getContrastRatio",
        path: "dist/index.js",
        import: "{ getContrastRatio }",
        limit: "2.97 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "9.52 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
