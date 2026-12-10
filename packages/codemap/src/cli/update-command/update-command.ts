import { loadConfig } from "../../config/load-config/load-config.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { removeStaleFacts } from "../../facts/remove-stale-facts/remove-stale-facts.js";
import { toFactsFilePath } from "../../facts/to-facts-file-path/to-facts-file-path.js";
import { writeFactsFile } from "../../facts/write-facts-file/write-facts-file.js";
import type { NoteIssueType } from "../../notes/classify-notes/classify-notes.type.js";
import { updateNotes } from "../../notes/update-notes/update-notes.js";
import type { CliCommandContextType } from "../command-registry/command-registry.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/**
 * Runs `codemap update`: writes one facts file per source file of every
 * package in the config, removes facts files whose source file is gone,
 * adds a stub for every note the config requires and lacks, and prints
 * the file counts and the missing, stale and orphan lists. The lists never
 * change the exit code; `codemap check` fails on them.
 *
 * A file two packages both include is written once, by the first package
 * in the config. A bad config or a missing tsconfig throws a
 * `CodemapConfigError`, which `runCli` turns into exit code 2.
 *
 * @param context - The command context from `runCli`.
 * @returns `0` when the facts are up to date, `2` for an unexpected argument.
 */
export async function runUpdateCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { argv, stdout, stderr, configPath } = context;
    const [unexpected] = argv;
    if (unexpected !== undefined) {
        stderr.write(
            `codemap update: unexpected argument "${unexpected}". It takes no arguments besides --config.\n`,
        );
        return 2;
    }
    const config = await loadConfig({ configPath });
    const factsDirectory = config.out.facts;
    const allFacts = extractProjectFacts(config);
    const written = new Set<string>();
    const counts = { written: 0, kept: 0 };
    for (const facts of allFacts) {
        written.add(toFactsFilePath({ factsDirectory, file: facts.file }));
        counts[await writeFactsFile({ factsDirectory, facts })] += 1;
    }
    const removed = await removeStaleFacts({ factsDirectory, keep: written });
    stdout.write(
        `codemap update: ${written.size} facts files, ${counts.written} written, ${counts.kept} kept, ${removed} removed.\n`,
    );
    const notes = await updateNotes({
        notesDirectory: config.out.notes,
        facts: allFacts,
        requiredKinds: config.require.summary,
    });
    stdout.write(
        `codemap update: ${notes.files} notes files, ${notes.written} written, ${notes.kept} kept.\n`,
    );
    for (const [name, issues] of Object.entries(notes.report)) {
        stdout.write(formatIssues(name, issues));
    }
    return 0;
}

/** One list as a header with its count, then one indented line per id with its reason. */
function formatIssues(name: string, issues: readonly NoteIssueType[]): string {
    return [
        `${name} (${issues.length}):\n`,
        ...issues.map((issue) => `    ${issue.id} (${issue.reason})\n`),
    ].join("");
}
