import { readFileSync } from "node:fs";
import type { UserConfig } from "tsdown";

// The page is a copy of Cytoscape, so its notice travels inside the script.
const cytoscapeLicense = readFileSync(
    new URL("node_modules/cytoscape/LICENSE", import.meta.url),
    "utf8",
)
    .replaceAll("\r\n", "\n")
    .trim();

/**
 * tsdown config for the script inside the map's page, `dist/viewer/viewer.js`.
 *
 * One classic script for the browser with Cytoscape bundled in, because the
 * page opens from disk and loads nothing else. It runs after the library
 * build, which empties `dist`. No source map: the page could not load it.
 */
const viewerConfig: UserConfig = {
    entry: { viewer: "src/viewer/viewer-main/viewer-main.ts" },
    outDir: "dist/viewer",
    format: "iife",
    globalName: "codemapViewer",
    platform: "browser",
    target: "es2022",
    deps: { alwaysBundle: [/.*/], onlyBundle: ["cytoscape"] },
    outputOptions: { entryFileNames: "viewer.js" },
    banner: { js: `/*! Cytoscape.js\n\n${cytoscapeLicense}\n*/` },
    minify: true,
    dts: false,
    sourcemap: false,
    clean: false,
};

export default viewerConfig;
