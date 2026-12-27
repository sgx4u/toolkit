import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { addNoteStubs } from "../add-note-stubs/add-note-stubs.js";
import { classifyNotes } from "../classify-notes/classify-notes.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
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
 * Brings the notes folder up to date with the facts: adds a stub for every note
 * the config requires and lacks, then sorts every note into missing, stale and
 * orphan with `classifyNotes`.
 * @throws {CodemapNotesError} When a notes file is not YAML or not a notes file, or a new one would overwrite a file spelled in another case.
 */
export async function updateNotes(options: {
    notesDirectory: string;
    facts: readonly FileFactsType[];
    requiredKinds: readonly string[];
    packagePaths?: readonly string[];
}): Promise<UpdateNotesResultType> {
    const { notesDirectory, facts, requiredKinds, packagePaths = [] } = options;
    const texts = await readNotesTexts(notesDirectory);
    const counts = { files: 0, written: 0, kept: 0 };

    for (const stub of planStubs({ facts, requiredKinds, packagePaths })) {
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
        if (texts.has(relativePath)) {
            await writeFile(notesFilePath, text);
        } else {
            await writeNewNotes({ notesFilePath, relativePath, text, texts });
        }
        texts.set(relativePath, text);
        counts.written += 1;
    }

    const notes = parseNotesTexts({ notesDirectory, texts });

    return {
        ...counts,
        report: classifyNotes({ facts, notes, requiredKinds, packagePaths }),
    };
}

/**
 * Creates a notes file, never over one that is there: a file system that
 * ignores case holds `Button.ts.yml` where `button.ts.yml` is asked for.
 * @throws {CodemapNotesError} When the path already holds a file.
 */
async function writeNewNotes(options: {
    notesFilePath: string;
    relativePath: string;
    text: string;
    texts: ReadonlyMap<string, string>;
}): Promise<void> {
    const { notesFilePath, relativePath, text, texts } = options;
    try {
        await writeFile(notesFilePath, text, { flag: "wx" });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
            throw error;
        }
        const wanted = relativePath.toLowerCase();
        const found = [...texts.keys()].find(
            (other) => other.toLowerCase() === wanted,
        );
        throw new CodemapNotesError(
            `Will not write ${relativePath}: the file is already there as ${found ?? "another spelling"}. Rename it, and the node ids in it, to match the source path.`,
            notesFilePath,
        );
    }
}

/**
 * The stubs each notes file needs: per source file with a required node, per
 * folder when required, and the project.
 */
function planStubs(options: {
    facts: readonly FileFactsType[];
    requiredKinds: readonly string[];
    packagePaths: readonly string[];
}): Array<{ target: NotesTargetType; fileStub?: boolean; nodeIds?: string[] }> {
    const { facts, requiredKinds, packagePaths } = options;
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
            packagePaths,
        )) {
            plans.push({ target: { kind: "folder", folder } });
        }
    }

    plans.push({ target: { kind: "project" } });
    return plans;
}
