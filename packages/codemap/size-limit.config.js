// Node built-ins are not shipped, so they are left out of the measured bundle.
// ts-morph is left out too: it bundles the TypeScript compiler (megabytes), and
// only `codemap update` loads it, through a dynamic import, never at import time.
// loadConfig carries zod (about 22 kB brotlied). size-limit also counts chunks loaded
// with import(), so runCli and the root include the `update` command and the zod it
// loads, though neither is read until `codemap update` runs.
const ignored = [
    "node:crypto",
    "node:fs",
    "node:fs/promises",
    "node:path",
    "node:process",
    "ts-morph",
];

/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "runCli",
        path: "dist/index.js",
        import: "{ runCli }",
        ignore: ignored,
        limit: "27.5 kB",
        brotli: true,
    },
    {
        name: "loadConfig",
        path: "dist/index.js",
        import: "{ loadConfig }",
        ignore: ignored,
        limit: "23 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        ignore: ignored,
        limit: "28 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
