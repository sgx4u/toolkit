/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "getDistance",
        path: "dist/index.js",
        import: "{ getDistance }",
        limit: "1.49 kB",
        brotli: true,
    },
    {
        name: "isPointInPolygon",
        path: "dist/index.js",
        import: "{ isPointInPolygon }",
        limit: "1.31 kB",
        brotli: true,
    },
    {
        name: "getGeohashRanges",
        path: "dist/index.js",
        import: "{ getGeohashRanges }",
        limit: "1.39 kB",
        brotli: true,
    },
    {
        name: "parseCoordinate",
        path: "dist/index.js",
        import: "{ parseCoordinate }",
        limit: "0.83 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "9.22 kB", brotli: true },
];

export default sizeLimitConfig;
