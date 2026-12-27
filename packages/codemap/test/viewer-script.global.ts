import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "tsdown";
import type { TestProject } from "vitest/node";
import viewerConfig from "../tsdown.viewer.config.js";

declare module "vitest" {
    // An interface, because Vitest types `provide` and `inject` by merging it.
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
    export interface ProvidedContext {
        viewerScript: string;
    }
}

/**
 * Bundles the page's script once for the whole run, as `pnpm build` does,
 * but into a temporary folder.
 *
 * @param project - The Vitest project, which hands the script to the tests.
 */
export default async function bundleViewerScript(
    project: TestProject,
): Promise<void> {
    const outDir = await mkdtemp(path.join(tmpdir(), "codemap-viewer-"));
    try {
        await build({
            ...viewerConfig,
            config: false,
            cwd: path.resolve(import.meta.dirname, ".."),
            logLevel: "error",
            outDir,
        });
        project.provide(
            "viewerScript",
            await readFile(path.join(outDir, "viewer.js"), "utf8"),
        );
    } finally {
        await rm(outDir, { recursive: true, force: true });
    }
}
