/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "createUuidV7",
        path: "dist/index.js",
        import: "{ createUuidV7 }",
        limit: "0.69 kB",
        brotli: true,
    },
    {
        name: "createNanoId",
        path: "dist/index.js",
        import: "{ createNanoId }",
        limit: "0.75 kB",
        brotli: true,
    },
    {
        name: "createUlid",
        path: "dist/index.js",
        import: "{ createUlid }",
        limit: "0.66 kB",
        brotli: true,
    },
    {
        name: "encodeNumericId",
        path: "dist/index.js",
        import: "{ encodeNumericId }",
        limit: "0.9 kB",
        brotli: true,
    },
    {
        name: "createReadableCode",
        path: "dist/index.js",
        import: "{ createReadableCode }",
        limit: "0.73 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "4.51 kB", brotli: true },
];

export default sizeLimitConfig;
