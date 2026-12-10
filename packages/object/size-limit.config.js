/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "isPlainObject",
        path: "dist/index.js",
        import: "{ isPlainObject }",
        limit: "1 kB",
    },
    {
        name: "pick",
        path: "dist/index.js",
        import: "{ pick }",
        limit: "1 kB",
    },
    {
        name: "getPath",
        path: "dist/index.js",
        import: "{ getPath }",
        limit: "1.7 kB",
    },
    {
        name: "cloneDeep",
        path: "dist/index.js",
        import: "{ cloneDeep }",
        limit: "2.15 kB",
    },
    {
        name: "mergeDeep",
        path: "dist/index.js",
        import: "{ mergeDeep }",
        limit: "2.7 kB",
    },
    {
        name: "isEqual",
        path: "dist/index.js",
        import: "{ isEqual }",
        limit: "2 kB",
    },
    {
        name: "flattenObject",
        path: "dist/index.js",
        import: "{ flattenObject }",
        limit: "2 kB",
    },
    {
        name: "convertKeys",
        path: "dist/index.js",
        import: "{ convertKeys }",
        limit: "2.75 kB",
    },
    {
        name: "root entry",
        path: "dist/index.js",
        limit: "22 kB",
    },
    {
        name: "createObject",
        path: "dist/index.js",
        import: "{ createObject }",
        limit: "23 kB",
    },
    {
        name: "json-patch",
        path: "dist/json-patch.js",
        limit: "4.4 kB",
    },
    {
        name: "hash",
        path: "dist/hash.js",
        limit: "3 kB",
    },
];

export default sizeLimitConfig;
