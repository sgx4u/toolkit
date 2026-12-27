import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { toNoteText } from "../../utils/note-text.util.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import {
    parseNotesTexts,
    toNotesAbsolutePath,
} from "../read-notes-directory/read-notes-directory.js";
import type {
    NoteEntryType,
    SourceNotesType,
} from "../read-notes-file/read-notes-file.type.js";

const runFile = promisify(execFile);

/** Enough for the list of every file of a large repository. */
const MAXIMUM_OUTPUT_BYTES = 256 * 1024 * 1024;

/**
 * Finds the notes on files and declarations that were edited since the last
 * commit: an entry whose `summary`, `inputs`, `outputs` or `rules` differ from
 * git `HEAD`, or that `HEAD` does not have.
 * @throws {CodemapNotesError} When git cannot read a notes file of `HEAD`.
 */
export async function findEditedEntries(options: {
    configDirectory: string;
    notesDirectory: string;
    notes: readonly SourceNotesType[];
    texts: ReadonlyMap<string, string>;
}): Promise<Set<string> | undefined> {
    const { configDirectory, notesDirectory, notes, texts } = options;
    const isRepository = await git(configDirectory, [
        "rev-parse",
        "--is-inside-work-tree",
    ]);

    if (isRepository?.trim() !== "true") {
        return undefined;
    }
    if (texts.size === 0) {
        return new Set();
    }

    const committed = new Map(
        (await readCommittedNotes(notesDirectory, texts)).flatMap(listEntries),
    );

    return new Set(
        notes
            .flatMap(listEntries)
            .filter(([id, text]) => committed.get(id) !== text)
            .map(([id]) => id),
    );
}

/** The source notes files as `HEAD` has them; none before the first commit. */
async function readCommittedNotes(
    notesDirectory: string,
    texts: ReadonlyMap<string, string>,
): Promise<SourceNotesType[]> {
    const listed = await git(notesDirectory, [
        "ls-tree",
        "-r",
        "-z",
        "--name-only",
        "HEAD",
    ]);

    const changed = await git(notesDirectory, [
        "diff",
        "--name-only",
        "--relative",
        "--no-renames",
        "-z",
        "HEAD",
        "--",
        ".",
    ]);

    if (listed === undefined || changed === undefined) {
        return []; // No commit yet.
    }

    const changedPaths = new Set(changed.split("\0"));
    const committed: SourceNotesType[] = [];
    for (const relativePath of listed.split("\0")) {
        const current = texts.get(relativePath);
        if (current === undefined) {
            continue;
        }
        const text = changedPaths.has(relativePath)
            ? await git(notesDirectory, [
                  "cat-file",
                  "blob",
                  `HEAD:./${relativePath}`,
              ])
            : current;
        if (text === undefined) {
            // Never read as "no notes": every entry would pass as edited.
            throw new CodemapNotesError(
                `git could not read ${relativePath} as committed in HEAD.`,
                toNotesAbsolutePath(notesDirectory, relativePath),
            );
        }
        committed.push(...parseCommitted(notesDirectory, relativePath, text));
    }
    return committed;
}

/**
 * Reads a committed notes file; one that is not valid counts as having no
 * notes.
 */
function parseCommitted(
    notesDirectory: string,
    relativePath: string,
    text: string,
): SourceNotesType[] {
    try {
        return parseNotesTexts({
            notesDirectory,
            texts: new Map([[relativePath, text]]),
        }).filter((notesFile) => notesFile.kind === "file");
    } catch (error) {
        if (error instanceof CodemapNotesError) {
            return [];
        }
        throw error;
    }
}

/** Each entry's id with its agent-written fields as one comparable text. */
function listEntries(notesFile: SourceNotesType): Array<[string, string]> {
    const entries: Array<[string, NoteEntryType]> = [...notesFile.nodes];
    if (notesFile.fileEntry !== undefined) {
        entries.unshift([notesFile.file, notesFile.fileEntry]);
    }

    return entries.map(([id, entry]) => [id, toNoteText(entry)]);
}

/** A git command's output, or `undefined` when git fails or is not installed. */
async function git(
    cwd: string,
    args: readonly string[],
): Promise<string | undefined> {
    try {
        const { stdout } = await runFile("git", [...args], {
            cwd,
            maxBuffer: MAXIMUM_OUTPUT_BYTES,
        });
        return stdout;
    } catch {
        return undefined;
    }
}
