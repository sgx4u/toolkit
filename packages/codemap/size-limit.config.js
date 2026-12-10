// Node built-ins are not shipped, so they are left out of the measured bundle.
// loadConfig and the root import carry zod (about 22 kB brotlied); runCli alone does not.
const nodeBuiltins = ["node:fs", "node:path", "node:process"];

/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "runCli",
        path: "dist/index.js",
        import: "{ runCli }",
        ignore: nodeBuiltins,
        limit: "1 kB",
        brotli: true,
    },
    {
        name: "loadConfig",
        path: "dist/index.js",
        import: "{ loadConfig }",
        ignore: nodeBuiltins,
        limit: "23 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        ignore: nodeBuiltins,
        limit: "23.5 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
