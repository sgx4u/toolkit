import path from "node:path";
import { loadConfig } from "../../config/load-config/load-config.js";
import { acknowledgeNotes } from "../../notes/acknowledge-notes/acknowledge-notes.js";
import type { NotesSelectionType } from "../../notes/acknowledge-notes/acknowledge-notes.type.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/**
 * Runs `codemap ack --all-edited` or `codemap ack <id> …`: stamps notes as
 * reviewed against the current code, and prints what it stamped. An id may be
 * written as a path from the working folder, as `show` takes it.
 */
export async function runAckCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { argv, stdout, stderr, cwd, configPath } = context;
    const selection = parseAckArguments(argv);
    if (typeof selection === "string") {
        stderr.write(`codemap ack: ${selection}\n`);
        return 2;
    }

    const config = await loadConfig({ configPath });
    const result = await acknowledgeNotes({
        config,
        configDirectory: path.dirname(configPath),
        selection,
        cwd,
        warn: (message) => {
            stderr.write(`codemap ack: warning: ${message}\n`);
        },
    });

    if (result.kind === "no-repository") {
        stderr.write(
            "codemap ack: --all-edited compares the notes with git HEAD, and this is not a git repository, or git is not installed. Name the ids to stamp instead.\n",
        );
        return 2;
    }

    if (result.kind === "unknown") {
        stderr.write(
            [
                "codemap ack: no note on a file or declaration has this id, so nothing was stamped:\n",
                ...result.ids.map((id) => `    ${id}\n`),
            ].join(""),
        );
        return 2;
    }

    const { edited, unedited, empty, skipped } = result;
    stdout.write(
        [
            `codemap ack: ${edited.length + unedited.length} acknowledged, ${empty.length + skipped.length} not stamped.\n`,
            ...edited.map((id) => `    ${id} (acknowledged)\n`),
            ...unedited.map((id) => `    ${id} (acknowledged without edit)\n`),
            ...empty.map((id) => `    ${id} (empty summary, not stamped)\n`),
            ...skipped.map(
                (id) => `    ${id} (code changed, note did not, not stamped)\n`,
            ),
        ].join(""),
    );

    return selection.kind === "ids" && empty.length > 0 ? 1 : 0;
}

/** The notes to stamp, or a message saying what is wrong with the arguments. */
function parseAckArguments(
    argv: readonly string[],
): NotesSelectionType | string {
    const option = argv.find(
        (argument) => argument.startsWith("-") && argument !== "--all-edited",
    );
    if (option !== undefined) {
        return `unexpected option "${option}". It takes --all-edited, or the ids to stamp.`;
    }

    const ids = argv.filter((argument) => argument !== "--all-edited");
    if (ids.length === argv.length) {
        return ids.length === 0
            ? "name the ids to stamp, or pass --all-edited."
            : { kind: "ids", ids };
    }

    return ids.length === 0
        ? { kind: "edited" }
        : "--all-edited takes no ids; pass one or the other.";
}
