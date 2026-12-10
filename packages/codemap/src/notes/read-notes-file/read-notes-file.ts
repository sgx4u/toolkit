import { parseDocument } from "yaml";
import * as z from "zod";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import type { NotesTargetType } from "../to-notes-file-path/to-notes-file-path.type.js";
import type { NoteEntryType, NotesFileType } from "./read-notes-file.type.js";

/**
 * Notes are parsed with YAML's failsafe schema, so every value is text: a
 * hash such as `012345678901` keeps its leading zero, and `schema: 1`
 * reads as `"1"`. An empty value reads as `""`.
 */
const reviewedSchema = z.looseObject({
    facts: z.string().optional(),
    body: z.string().optional(),
    file: z.string().optional(),
});

const entrySchema = z.union([
    z.literal(""),
    z.looseObject({
        summary: z.string().optional(),
        reviewed: reviewedSchema.optional(),
    }),
]);

const sourceNotesSchema = z.looseObject({
    schema: z.literal("1"),
    file: entrySchema.optional(),
    nodes: z
        .union([z.literal(""), z.record(z.string(), entrySchema)])
        .optional(),
});

const summaryNotesSchema = z.looseObject({
    schema: z.literal("1"),
    summary: z.string().optional(),
});

/**
 * Reads one notes file's text into what the tool checks: each note's
 * `summary` and `reviewed` hashes. Every other field (`inputs`, `outputs`,
 * `rules`, a project's `layers`) is the agent's and is not read here.
 *
 * An entry written with no value counts as a note with an empty summary.
 *
 * @param options - The file's text, its absolute path for messages, and what it is about.
 * @returns The notes the file holds.
 * @throws {CodemapNotesError} When the text is not YAML or not the shape of a notes file.
 */
export function readNotesFile(options: {
    text: string;
    notesFilePath: string;
    target: NotesTargetType;
}): NotesFileType {
    const { text, notesFilePath, target } = options;
    const document = parseDocument(text, { schema: "failsafe" });
    const [error] = document.errors;
    if (error !== undefined) {
        throw new CodemapNotesError(
            `${notesFilePath} is not valid YAML: ${error.message}`,
            notesFilePath,
        );
    }
    const value: unknown = document.toJS();
    if (target.kind !== "file") {
        const parsed = summaryNotesSchema.safeParse(value);
        if (!parsed.success) {
            throw notesShapeError(notesFilePath, parsed.error);
        }
        const summary = parsed.data.summary ?? "";
        return target.kind === "folder"
            ? { kind: "folder", folder: target.folder, summary }
            : { kind: "project", summary };
    }
    const parsed = sourceNotesSchema.safeParse(value);
    if (!parsed.success) {
        throw notesShapeError(notesFilePath, parsed.error);
    }
    const { file, nodes } = parsed.data;
    return {
        kind: "file",
        file: target.file,
        fileEntry: file === undefined ? undefined : toEntry(file),
        nodes: new Map(
            Object.entries(
                nodes === "" || nodes === undefined ? {} : nodes,
            ).map(([id, entry]) => [id, toEntry(entry)]),
        ),
    };
}

function toEntry(entry: z.infer<typeof entrySchema>): NoteEntryType {
    if (entry === "") {
        return { summary: "", reviewed: {} };
    }
    const reviewed: NoteEntryType["reviewed"] = {};
    for (const key of ["facts", "body", "file"] as const) {
        const hash = entry.reviewed?.[key];
        if (hash !== undefined) {
            reviewed[key] = hash;
        }
    }
    return { summary: entry.summary ?? "", reviewed };
}

function notesShapeError(
    notesFilePath: string,
    error: z.ZodError,
): CodemapNotesError {
    return new CodemapNotesError(
        `${notesFilePath} is not a notes file:\n${z.prettifyError(error)}`,
        notesFilePath,
    );
}
