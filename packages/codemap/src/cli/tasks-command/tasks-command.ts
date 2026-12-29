import { writeBlocks } from "../../docs/write-blocks/write-blocks.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import {
    formatDocPath,
    formatDocsFinding,
    resolveDocsFolder,
} from "../resolve-docs-folder/resolve-docs-folder.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/**
 * Runs `codemap tasks [--docs <folder>]`: rewrites the **Next up** list and
 * every module's task table from the task files, between their markers, and
 * prints the pages it changed.
 */
export async function runTasksCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const folder = await resolveDocsFolder("tasks", context);
    if (folder === undefined) {
        return 2;
    }

    const result = await writeBlocks(folder.directory);
    if (result.kind === "blocked") {
        context.stderr.write(
            [
                "codemap tasks: nothing was written, because the blocks cannot be made from these files:\n",
                ...result.findings.map((finding) =>
                    formatDocsFinding(folder, finding),
                ),
            ].join(""),
        );
        return 1;
    }

    const { changed, blocks } = result;
    context.stdout.write(
        [
            `codemap tasks: ${changed.length} of ${blocks} ${blocks === 1 ? "block" : "blocks"} updated.\n`,
            ...changed.map(
                (docPath) => `    ${formatDocPath(folder, docPath)}\n`,
            ),
        ].join(""),
    );

    return 0;
}
