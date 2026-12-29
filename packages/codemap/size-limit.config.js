// Node built-ins are not shipped, so they are left out of the measured bundle.
// ts-morph is left out too: it bundles the TypeScript compiler (megabytes), and
// only `codemap update` loads it, through a dynamic import, never at import time.
// loadConfig carries zod (about 22 kB brotlied).
// A check with `entry` counts what an import loads: its chunk and the chunks that
// imports statically. size-limit otherwise adds every chunk behind an import(), and
// rolldown emits those even for loadConfig alone, which never loads a command.
// "commands" has no `entry`, so it is the sum of the root and every command's chunks.
// It grows with each extractor, the notes code and each command. Commands that read
// source files share one chunk (`load-commands`); `docs-check` has its own, because
// it must not load ts-morph.
// yaml is left out like ts-morph: only the notes code and the docs code behind
// those commands import it, so no import of the package loads it.
// Cytoscape is left out for the same reason: only `codemap build` loads it.
const ignored = [
    "cytoscape",
    "cytoscape-fcose",
    "node:child_process",
    "node:crypto",
    "node:fs",
    "node:fs/promises",
    "node:path",
    "node:process",
    "node:url",
    "node:util",
    "ts-morph",
    "yaml",
];

/** @type {import("size-limit").SizeLimitConfig} */
const sizeLimitConfig = [
    {
        name: "runCli",
        path: "dist/index.js",
        import: "{ runCli }",
        entry: ["index"],
        ignore: ignored,
        limit: "1.18 kB",
        brotli: true,
    },
    {
        name: "loadConfig",
        path: "dist/index.js",
        import: "{ loadConfig }",
        entry: ["index"],
        ignore: ignored,
        limit: "23.04 kB",
        brotli: true,
    },
    {
        name: "root",
        path: "dist/index.js",
        entry: ["index"],
        ignore: ignored,
        limit: "25.68 kB",
        brotli: true,
    },
    {
        name: "commands",
        path: "dist/index.js",
        ignore: ignored,
        limit: "99.63 kB",
        brotli: true,
    },
];

export default sizeLimitConfig;
