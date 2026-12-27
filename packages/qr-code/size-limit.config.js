/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "createQrCode",
        path: "dist/index.js",
        import: "{ createQrCode }",
        limit: "2.44 kB",
        brotli: true,
    },
    {
        name: "formatQrCodeSvg",
        path: "dist/index.js",
        import: "{ formatQrCodeSvg }",
        limit: "3.03 kB",
        brotli: true,
    },
    {
        name: "formatWifiQrText",
        path: "dist/index.js",
        import: "{ formatWifiQrText }",
        limit: "0.49 kB",
        brotli: true,
    },
    {
        name: "createBarcode",
        path: "dist/index.js",
        import: "{ createBarcode }",
        limit: "1.47 kB",
        brotli: true,
    },
    {
        name: "formatBarcodeSvg",
        path: "dist/index.js",
        import: "{ formatBarcodeSvg }",
        limit: "2.19 kB",
        brotli: true,
    },
    { name: "root", path: "dist/index.js", limit: "5.03 kB", brotli: true },
];

export default sizeLimitConfig;
