/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "createEventEmitter",
        path: "dist/index.js",
        import: "{ createEventEmitter }",
        limit: "1.04 kB",
        brotli: true,
    },
    {
        name: "createStore",
        path: "dist/index.js",
        import: "{ createStore }",
        limit: "1.35 kB",
        brotli: true,
    },
    {
        name: "createStateMachine",
        path: "dist/index.js",
        import: "{ createStateMachine }",
        limit: "1.3 kB",
        brotli: true,
    },
    {
        name: "iterateEvents",
        path: "dist/index.js",
        import: "{ iterateEvents }",
        limit: "0.53 kB",
        brotli: true,
    },
    {
        name: "createHistory",
        path: "dist/index.js",
        import: "{ createHistory }",
        limit: "1.25 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        limit: "4.39 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
