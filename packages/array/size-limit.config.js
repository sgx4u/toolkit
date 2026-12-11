/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "chunk",
        path: "dist/index.js",
        import: "{ chunk }",
        limit: "1 kB",
    },
    {
        name: "getUniqueItems",
        path: "dist/index.js",
        import: "{ getUniqueItems }",
        limit: "1.15 kB",
    },
    {
        name: "partition",
        path: "dist/index.js",
        import: "{ partition }",
        limit: "1 kB",
    },
    {
        name: "sortBy",
        path: "dist/index.js",
        import: "{ sortBy }",
        limit: "2 kB",
    },
    {
        name: "diffArraySequence",
        path: "dist/index.js",
        import: "{ diffArraySequence }",
        limit: "2 kB",
    },
    {
        name: "getLongestCommonSubsequence",
        path: "dist/index.js",
        import: "{ getLongestCommonSubsequence }",
        limit: "2 kB",
    },
    {
        name: "binItems",
        path: "dist/index.js",
        import: "{ binItems }",
        limit: "1.6 kB",
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "22 kB",
    },
    {
        name: "createArray",
        path: "dist/index.js",
        import: "{ createArray }",
        limit: "22 kB",
    },
    {
        name: "async",
        path: "dist/async.js",
        limit: "4 kB",
    },
    {
        name: "combinatorics",
        path: "dist/combinatorics.js",
        limit: "2.05 kB",
    },
];

export default sizeLimitConfig;
