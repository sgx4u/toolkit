// Node built-ins are not shipped, so they are left out of the measured bundle.
// ts-morph is left out too: it bundles the TypeScript compiler (megabytes), and
// only `codemap update` loads it, through a dynamic import, never at import time.
// loadConfig carries zod (about 22 kB brotlied). size-limit also counts chunks loaded
// with import(), so runCli and the root include the `update` command and the zod it
// loads, though neither is read until `codemap update` runs.
// That chunk grows with each extractor (edges, NestJS, React and Next.js), the
// notes code and `check`, so runCli and the root budgets grow with it; loadConfig
// does not load it. Every command that reads source files is in that one chunk
// (`load-commands`): with one chunk per command, rolldown emitted them all even
// for loadConfig alone, and size-limit counted them.
// yaml is left out like ts-morph: only the notes code in that same `update` chunk
// imports it, so no import of the package loads it.
const ignored = [
    "node:crypto",
    "node:fs",
    "node:fs/promises",
    "node:path",
    "node:process",
    "ts-morph",
    "yaml",
];

/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "runCli",
        path: "dist/index.js",
        import: "{ runCli }",
        ignore: ignored,
        limit: "35 kB",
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
        limit: "35.5 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
