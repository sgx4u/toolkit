import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { addNoteStubs } from "../add-note-stubs/add-note-stubs.js";
import { classifyNotes } from "../classify-notes/classify-notes.js";
import { isNoteRequired } from "../is-note-required/is-note-required.js";
import { listFolders } from "../list-folders/list-folders.js";
import {
    parseNotesTexts,
    readNotesTexts,
    toNotesAbsolutePath,
} from "../read-notes-directory/read-notes-directory.js";
import { toNotesRelativePath } from "../to-notes-file-path/to-notes-file-path.js";
import type { NotesTargetType } from "../to-notes-file-path/to-notes-file-path.type.js";
import type { UpdateNotesResultType } from "./update-notes.type.js";

/**
 * Brings the notes folder up to date with the facts: adds a stub for every
 * note the config requires and lacks, then sorts every note into missing,
 * stale and orphan with `classifyNotes`.
 *
 * A notes file is written only when it gains a stub, so a second run
 * writes nothing. No note is ever changed or removed, not even an orphan:
 * removing one is the agent's decision.
 *
 * @param options - The absolute notes folder (`out.notes`), every file's facts, and the config's `require.summary`.
 * @returns The file counts and the three lists.
 * @throws {CodemapNotesError} When a notes file is not YAML or not a notes file.
 */
export async function updateNotes(options: {
    notesDirectory: string;
    facts: readonly FileFactsType[];
    requiredKinds: readonly string[];
}): Promise<UpdateNotesResultType> {
    const { notesDirectory, facts, requiredKinds } = options;
    const texts = await readNotesTexts(notesDirectory);
    const counts = { files: 0, written: 0, kept: 0 };
    for (const stub of planStubs(facts, requiredKinds)) {
        const relativePath = toNotesRelativePath(stub.target);
        const notesFilePath = toNotesAbsolutePath(notesDirectory, relativePath);
        const text = addNoteStubs({
            ...stub,
            text: texts.get(relativePath),
            notesFilePath,
        });
        counts.files += 1;
        if (text === undefined) {
            counts.kept += 1;
            continue;
        }
        await mkdir(path.dirname(notesFilePath), { recursive: true });
        await writeFile(notesFilePath, text);
        texts.set(relativePath, text);
        counts.written += 1;
    }
    const notes = parseNotesTexts({ notesDirectory, texts });
    return {
        ...counts,
        report: classifyNotes({ facts, notes, requiredKinds }),
    };
}

/** The stubs each notes file needs: per source file with a required node, per folder when required, and the project. */
function planStubs(
    facts: readonly FileFactsType[],
    requiredKinds: readonly string[],
): Array<{ target: NotesTargetType; fileStub?: boolean; nodeIds?: string[] }> {
    const plans: Array<{
        target: NotesTargetType;
        fileStub?: boolean;
        nodeIds?: string[];
    }> = [];
    for (const fileFacts of facts) {
        const required = fileFacts.nodes.filter((node) =>
            isNoteRequired(node, requiredKinds),
        );
        if (required.length === 0) {
            continue;
        }
        plans.push({
            target: { kind: "file", file: fileFacts.file },
            fileStub: required.some((node) => node.kind === "file"),
            nodeIds: required
                .filter((node) => node.kind !== "file")
                .map((node) => node.id),
        });
    }
    if (requiredKinds.includes("folder")) {
        for (const folder of listFolders(
            facts.map((fileFacts) => fileFacts.file),
        )) {
            plans.push({ target: { kind: "folder", folder } });
        }
    }
    plans.push({ target: { kind: "project" } });
    return plans;
}
