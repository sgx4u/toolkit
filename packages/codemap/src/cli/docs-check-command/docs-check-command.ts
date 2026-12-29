import path from "node:path";
import { checkDocs } from "../../docs/check-docs/check-docs.js";
import { formatOption } from "../../utils/format-option.util.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import {
    formatDocsFinding,
    resolveDocsFolder,
} from "../resolve-docs-folder/resolve-docs-folder.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/**
 * Runs `codemap docs-check [--docs <folder>]`: checks the docs folder against
 * the docs standard and prints each problem as `path: message`.
 */
export async function runDocsCheckCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const folder = await resolveDocsFolder("docs-check", context);
    if (folder === undefined) {
        return 2;
    }

    const { findings, notices } = await checkDocs({
        docsDirectory: folder.directory,
        configPath:
            folder.isNamed && !context.isConfigPathGiven
                ? // Another docs folder has a code map of its own.
                  path.join(folder.directory, "graph", "codemap.config.json")
                : context.configPath,
        docsOption: formatOption(
            "--docs",
            // `shownPath` is empty when the command runs in the docs folder.
            folder.isNamed ? folder.shownPath || "." : undefined,
        ),
    });

    context.stdout.write(
        [
            `codemap docs-check: ${findings.length} ${findings.length === 1 ? "finding" : "findings"}.\n`,
            ...notices.map((notice) => `    Notice: ${notice}.\n`),
            ...findings.map((finding) => formatDocsFinding(folder, finding)),
        ].join(""),
    );

    return findings.length > 0 ? 1 : 0;
}
