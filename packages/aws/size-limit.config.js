/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "signAwsRequest",
        path: "dist/index.js",
        import: "{ signAwsRequest }",
        limit: "3.24 kB",
        brotli: true,
    },
    {
        name: "presignAwsUrl",
        path: "dist/index.js",
        import: "{ presignAwsUrl }",
        limit: "3.1 kB",
        brotli: true,
    },
    {
        name: "presignS3Post",
        path: "dist/index.js",
        import: "{ presignS3Post }",
        limit: "2.79 kB",
        brotli: true,
    },
    {
        name: "formatS3ObjectUrl",
        path: "dist/index.js",
        import: "{ formatS3ObjectUrl }",
        limit: "0.87 kB",
        brotli: true,
    },
    {
        name: "presignCloudFrontUrl",
        path: "dist/index.js",
        import: "{ presignCloudFrontUrl }",
        limit: "2.38 kB",
        brotli: true,
    },
    {
        name: "createCloudFrontCookies",
        path: "dist/index.js",
        import: "{ createCloudFrontCookies }",
        limit: "2.03 kB",
        brotli: true,
    },
    {
        name: "createAwsEventStreamParser",
        path: "dist/index.js",
        import: "{ createAwsEventStreamParser }",
        limit: "1.2 kB",
        brotli: true,
    },
    {
        name: "encodeDynamoDbItem",
        path: "dist/index.js",
        import: "{ encodeDynamoDbItem }",
        limit: "1.04 kB",
        brotli: true,
    },
    {
        name: "decodeDynamoDbItem",
        path: "dist/index.js",
        import: "{ decodeDynamoDbItem }",
        limit: "1.38 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "8.21 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
