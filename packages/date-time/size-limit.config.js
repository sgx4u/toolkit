/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "getDateParts",
        path: "dist/index.js",
        import: "{ getDateParts }",
        limit: "1.83 kB",
        brotli: true,
    },
    {
        name: "addDuration",
        path: "dist/index.js",
        import: "{ addDuration }",
        limit: "2.39 kB",
        brotli: true,
    },
    {
        name: "formatDate",
        path: "dist/index.js",
        import: "{ formatDate }",
        limit: "3.81 kB",
        brotli: true,
    },
    {
        name: "getNextCronRuns",
        path: "dist/index.js",
        import: "{ getNextCronRuns }",
        limit: "5.22 kB",
        brotli: true,
    },
    {
        name: "getComparisonInterval",
        path: "dist/index.js",
        import: "{ getComparisonInterval }",
        limit: "3.37 kB",
        brotli: true,
    },
    {
        name: "getMoonPhase",
        path: "dist/index.js",
        import: "{ getMoonPhase }",
        limit: "2.69 kB",
        brotli: true,
    },
    {
        name: "getSunTimes",
        path: "dist/index.js",
        import: "{ getSunTimes }",
        limit: "3.02 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "61.44 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
