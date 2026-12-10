/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "sanitizeHTML",
        path: "dist/index.js",
        import: "{ sanitizeHTML }",
        limit: "22.34 kB",
        brotli: true,
    },
    {
        name: "createSanitizer",
        path: "dist/index.js",
        import: "{ createSanitizer }",
        limit: "22.37 kB",
        brotli: true,
    },
    {
        name: "defaultSanitizerConfig",
        path: "dist/index.js",
        import: "{ defaultSanitizerConfig }",
        limit: "0.65 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "22.39 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
