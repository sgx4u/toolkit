import { parseDocument, visit } from "yaml";
import type { Document } from "yaml";
import * as z from "zod";
import { refuseUnreadable } from "../../utils/notes-document.util.js";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import type { NotesTargetType } from "../to-notes-file-path/to-notes-file-path.type.js";
import type { NoteEntryType, NotesFileType } from "./read-notes-file.type.js";

/**
 * Notes are parsed with YAML's failsafe schema, so every value is text: a hash
 * such as `012345678901` keeps its leading zero, and `schema: 1` reads as
 * `"1"`.
 */
const PLAIN_NULLS: ReadonlySet<string> = new Set(["~", "null", "Null", "NULL"]);

const reviewedSchema = z.looseObject({
    facts: z.string().optional(),
    body: z.string().optional(),
    file: z.string().optional(),
    text: z.string().optional(),
});

const inputsSchema = z.union([z.literal(""), z.record(z.string(), z.string())]);

const rulesSchema = z.union([z.literal(""), z.array(z.string())]);

const entrySchema = z.union([
    z.literal(""),
    z.looseObject({
        summary: z.string().optional(),
        inputs: inputsSchema.optional(),
        outputs: z.string().optional(),
        rules: rulesSchema.optional(),
        reviewed: z.union([z.literal(""), reviewedSchema]).optional(),
    }),
]);

const sourceNotesSchema = z.looseObject({
    schema: z.literal("1"),
    file: entrySchema.optional(),
    nodes: z
        .union([z.literal(""), z.record(z.string(), entrySchema)])
        .optional(),
});

const folderNotesSchema = z.looseObject({
    schema: z.literal("1"),
    summary: z.string().optional(),
    rules: rulesSchema.optional(),
});

const projectNotesSchema = folderNotesSchema.extend({
    packages: z
        .union([
            z.literal(""),
            z.array(
                z.looseObject({
                    id: z.string(),
                    summary: z.string().optional(),
                }),
            ),
        ])
        .optional(),
    layers: z
        .union([
            z.literal(""),
            z.array(
                z.looseObject({
                    id: z.string(),
                    name: z.string().optional(),
                    nodes: z
                        .union([z.literal(""), z.array(z.string())])
                        .optional(),
                }),
            ),
        ])
        .optional(),
});

/**
 * Reads one notes file's text into what the tool checks: each note's `summary`,
 * `inputs`, `outputs`, `rules` and `reviewed` hashes, and the `packages` and
 * `layers` of the project note.
 * @throws {CodemapNotesError} When the text is not YAML, is empty, uses an anchor, alias or merge key, or is not the shape of a notes file.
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

    refuseUnreadable(document, notesFilePath);
    emptyPlainNulls(document);
    const value: unknown = document.toJS();

    if (target.kind === "folder") {
        const parsed = folderNotesSchema.safeParse(value);
        if (!parsed.success) {
            throw notesShapeError(notesFilePath, parsed.error);
        }

        const { summary = "", rules } = parsed.data;
        return {
            kind: "folder",
            folder: target.folder,
            summary,
            rules: toList(rules),
        };
    }

    if (target.kind === "project") {
        const parsed = projectNotesSchema.safeParse(value);
        if (!parsed.success) {
            throw notesShapeError(notesFilePath, parsed.error);
        }

        const { summary = "", rules, packages, layers } = parsed.data;
        return {
            kind: "project",
            summary,
            rules: toList(rules),
            packages: toList(packages).map((entry) => ({
                id: entry.id,
                summary: entry.summary ?? "",
            })),
            layers: toList(layers).map((layer) => ({
                name:
                    layer.name === undefined || layer.name === ""
                        ? layer.id
                        : layer.name,
                nodes: toList(layer.nodes),
            })),
        };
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

/**
 * The failsafe schema reads `~` and `null` as text, but a writer who types
 * either as a value means no value, so each written plain is read as empty.
 */
function emptyPlainNulls(document: Document): void {
    visit(document, {
        Scalar(key, node) {
            if (
                key !== "key" &&
                node.type === "PLAIN" &&
                PLAIN_NULLS.has(node.source ?? "")
            ) {
                node.value = "";
            }
        },
    });
}

/** The error for YAML that is not a notes file. */
function notesShapeError(
    notesFilePath: string,
    error: z.ZodError,
): CodemapNotesError {
    return new CodemapNotesError(
        `${notesFilePath} is not a notes file:\n${z.prettifyError({ issues: openUnions(error.issues) })}`,
        notesFilePath,
    );
}

/** Turns a note as written into one with every field filled. */
function toEntry(written: z.infer<typeof entrySchema>): NoteEntryType {
    const entry = written === "" ? {} : written;
    const reviewed: NoteEntryType["reviewed"] = {};

    for (const key of ["facts", "body", "file", "text"] as const) {
        const hash = entry.reviewed === "" ? undefined : entry.reviewed?.[key];
        if (hash !== undefined) {
            reviewed[key] = hash;
        }
    }

    return {
        summary: entry.summary ?? "",
        inputs: entry.inputs === "" ? {} : (entry.inputs ?? {}),
        outputs: entry.outputs ?? "",
        rules: toList(entry.rules),
        reviewed,
    };
}

/** A list as written, where an absent or empty value is no items. */
function toList<Item>(written: readonly Item[] | "" | undefined): Item[] {
    return written === undefined || written === "" ? [] : [...written];
}

/** Replaces "Invalid input" of a field that may be empty with what is wrong inside it. */
function openUnions(issues: readonly z.core.$ZodIssue[]): z.core.$ZodIssue[] {
    return issues.flatMap((issue) =>
        issue.code === "invalid_union"
            ? openUnions(issue.errors.at(-1) ?? []).map((inner) => ({
                  ...inner,
                  path: [...issue.path, ...inner.path],
              }))
            : [issue],
    );
}
