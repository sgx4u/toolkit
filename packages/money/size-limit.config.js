/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "addMoney",
        path: "dist/index.js",
        import: "{ addMoney }",
        limit: "0.28 kB",
        brotli: true,
    },
    {
        name: "allocateMoney",
        path: "dist/index.js",
        import: "{ allocateMoney }",
        limit: "0.79 kB",
        brotli: true,
    },
    {
        name: "sumLineItems",
        path: "dist/index.js",
        import: "{ sumLineItems }",
        limit: "3.21 kB",
        brotli: true,
    },
    {
        name: "formatMoney",
        path: "dist/index.js",
        import: "{ formatMoney }",
        limit: "0.81 kB",
        brotli: true,
    },
    {
        name: "parseMoney",
        path: "dist/index.js",
        import: "{ parseMoney }",
        limit: "4.92 kB",
        brotli: true,
    },
    {
        name: "calculateLoanPayment",
        path: "dist/index.js",
        import: "{ calculateLoanPayment }",
        limit: "1.15 kB",
        brotli: true,
    },
    {
        name: "calculateInternalRateOfReturn",
        path: "dist/index.js",
        import: "{ calculateInternalRateOfReturn }",
        limit: "0.69 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "11.07 kB", brotli: true },
];

export default sizeLimitConfig;
