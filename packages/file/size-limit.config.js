// Node built-ins are not shipped, so they are left out of the measured bundle.
const ignored = [
    "node:crypto",
    "node:fs",
    "node:fs/promises",
    "node:path",
    "node:stream",
];

/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "detectFileType",
        path: "dist/index.js",
        import: "{ detectFileType }",
        limit: "3.44 kB",
        brotli: true,
    },
    {
        name: "getImageDimensions",
        path: "dist/index.js",
        import: "{ getImageDimensions }",
        limit: "2.57 kB",
        brotli: true,
    },
    {
        name: "matchesFileAccept",
        path: "dist/index.js",
        import: "{ matchesFileAccept }",
        limit: "2.57 kB",
        brotli: true,
    },
    {
        name: "splitFileName",
        path: "dist/index.js",
        import: "{ splitFileName }",
        limit: "0.1 kB",
        brotli: true,
    },
    {
        name: "writeFileAtomic",
        path: "dist/node.js",
        import: "{ writeFileAtomic }",
        ignore: ignored,
        limit: "2.28 kB",
        brotli: true,
    },
    {
        name: "withFileLock",
        path: "dist/node.js",
        import: "{ withFileLock }",
        ignore: ignored,
        limit: "2.33 kB",
        brotli: true,
    },
    {
        name: "FileLockError",
        path: "dist/node.js",
        import: "{ FileLockError }",
        ignore: ignored,
        limit: "0.11 kB",
        brotli: true,
    },
    {
        name: "findUp",
        path: "dist/node.js",
        import: "{ findUp }",
        ignore: ignored,
        limit: "0.58 kB",
        brotli: true,
    },
    {
        name: "resolveInside",
        path: "dist/node.js",
        import: "{ resolveInside }",
        ignore: ignored,
        limit: "1.65 kB",
        brotli: true,
    },
    {
        name: "findFiles",
        path: "dist/node.js",
        import: "{ findFiles }",
        ignore: ignored,
        limit: "8.22 kB",
        brotli: true,
    },
    {
        name: "fitDimensions",
        path: "dist/index.js",
        import: "{ fitDimensions }",
        limit: "0.27 kB",
        brotli: true,
    },
    {
        name: "resizeImage",
        path: "dist/index.js",
        import: "{ resizeImage }",
        limit: "1.06 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "8.42 kB",
        brotli: true,
    },
    {
        name: "node root",
        path: "dist/node.js",
        ignore: ignored,
        limit: "11.89 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
