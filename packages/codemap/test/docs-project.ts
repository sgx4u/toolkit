import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runCommand } from "./cli-project.js";
import type { CommandResultType } from "./cli-project.js";
import { createTemporaryDirectory } from "./temporary-directory.js";

const validDocs = fileURLToPath(new URL("fixtures/docs-ok/", import.meta.url));

/**
 * Copies the valid docs fixture into a temporary project, as its `docs/`
 * folder, so a test can break one thing in it.
 *
 * @returns The project's absolute path.
 */
export async function createDocsProject(): Promise<string> {
    const project = await createTemporaryDirectory();
    await cp(validDocs, path.join(project, "docs"), { recursive: true });
    return project;
}

/**
 * Changes one file of a project's `docs/` folder.
 *
 * @param project - The project from `createDocsProject`.
 * @param file - The file, relative to `docs/`, with `/`.
 * @param edit - Gives the new text for the current one. It must change it, so a test never passes on a typo.
 */
export async function editDoc(
    project: string,
    file: string,
    edit: (text: string) => string,
): Promise<void> {
    const filePath = path.join(project, "docs", ...file.split("/"));
    const text = await readFile(filePath, "utf8");
    const edited = edit(text);
    if (edited === text) {
        throw new Error(`the edit changed nothing in ${file}`);
    }

    await writeFile(filePath, edited);
}

/**
 * Runs `codemap docs-check` on a project's `docs/` folder.
 *
 * @param project - The project from `createDocsProject`.
 * @returns The exit code, and the printed findings without their indent and the `docs/` in front.
 */
export async function checkProjectDocs(project: string): Promise<{
    exitCode: number;
    findings: string[];
    result: CommandResultType;
}> {
    const result = await runCommand(project, ["docs-check"]);
    return {
        exitCode: result.exitCode,
        findings: result.stdout
            .split("\n")
            .filter((line) => line.startsWith("    docs/"))
            .map((line) => line.slice("    docs/".length)),
        result,
    };
}
