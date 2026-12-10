/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "isBlank",
        path: "dist/index.js",
        import: "{ isBlank }",
        limit: "1 kB",
    },
    {
        name: "toCamelCase",
        path: "dist/index.js",
        import: "{ toCamelCase }",
        limit: "2.41 kB",
    },
    {
        name: "truncate",
        path: "dist/index.js",
        import: "{ truncate }",
        limit: "2.01 kB",
    },
    {
        name: "wrapText",
        path: "dist/index.js",
        import: "{ wrapText }",
        limit: "2.45 kB",
    },
    {
        name: "getDisplayWidth",
        path: "dist/index.js",
        import: "{ getDisplayWidth }",
        limit: "2.5 kB",
    },
    {
        name: "truncateToDisplayWidth",
        path: "dist/index.js",
        import: "{ truncateToDisplayWidth }",
        limit: "2.5 kB",
    },
    {
        name: "slugify",
        path: "dist/index.js",
        import: "{ slugify }",
        limit: "2 kB",
    },
    {
        name: "isEmail",
        path: "dist/index.js",
        import: "{ isEmail }",
        limit: "1.75 kB",
    },
    {
        name: "isURL",
        path: "dist/index.js",
        import: "{ isURL }",
        limit: "1.8 kB",
    },
    {
        name: "pluralize",
        path: "dist/index.js",
        import: "{ pluralize }",
        limit: "2.5 kB",
    },
    {
        name: "createString",
        path: "dist/index.js",
        import: "{ createString }",
        limit: "27.33 kB",
    },
    {
        name: "Root entry",
        path: "dist/index.js",
        limit: "28.24 kB",
    },
    {
        name: "transliterate",
        path: "dist/transliterate.js",
        limit: "20 kB",
    },
    {
        name: "html entities",
        path: "dist/html-entities.js",
        limit: "12.78 kB",
    },
    {
        name: "getHTMLAttributeURLScheme",
        path: "dist/html-parser.js",
        import: "{ getHTMLAttributeURLScheme }",
        limit: "0.65 kB",
    },
    {
        name: "html parser",
        path: "dist/html-parser.js",
        limit: "15.5 kB",
    },
    {
        name: "locale validators",
        path: "dist/validators/locale.js",
        limit: "8 kB",
    },
];

export default sizeLimitConfig;
