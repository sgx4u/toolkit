/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "runCli",
        path: "dist/index.js",
        import: "{ runCli }",
        limit: "0.5 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "0.5 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
