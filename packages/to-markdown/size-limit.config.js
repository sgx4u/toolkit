/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "toMarkdown",
        path: "dist/index.js",
        import: "{ toMarkdown }",
        limit: "23.5 kB",
        brotli: true,
    },
    {
        name: "createMarkdownConverter",
        path: "dist/index.js",
        import: "{ createMarkdownConverter }",
        limit: "23.5 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "23.6 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
