import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { lintProse } from "../lint-prose/lint-prose.js";
import type { ProseIssueType } from "./find-prose-issues.type.js";

/** The fields of a note that hold prose. */
type NoteTextsType = {
    summary: string;
    inputs?: Readonly<Record<string, string>>;
    outputs?: string;
    rules: readonly string[];
};

/**
 * Checks every field an agent writes, in every notes file, with `lintProse`:
 * each `summary`, input description, `outputs` and `rules` item, and the
 * project note's package summaries.
 */
export function findProseIssues(options: {
    notes: readonly NotesFileType[];
    prose: CodemapConfigType["prose"];
}): ProseIssueType[] {
    const { notes, prose } = options;
    return listNoteTexts(notes).flatMap(({ id, texts }) =>
        listFields(texts).flatMap(([field, text]) =>
            lintProse({ text, prose }).map((reason) => ({ id, field, reason })),
        ),
    );
}

/** The texts of every note, with the node id each belongs to. */
function listNoteTexts(
    notes: readonly NotesFileType[],
): Array<{ id: string; texts: NoteTextsType }> {
    return notes.flatMap<{ id: string; texts: NoteTextsType }>((notesFile) => {
        if (notesFile.kind === "folder") {
            return [
                {
                    id: `${FOLDER_NODE_ID_PREFIX}${notesFile.folder}`,
                    texts: notesFile,
                },
            ];
        }
        if (notesFile.kind === "project") {
            return [
                { id: PROJECT_NODE_ID, texts: notesFile },
                ...notesFile.packages.map(({ id, summary }) => ({
                    id,
                    texts: { summary, rules: [] },
                })),
            ];
        }
        const { file, fileEntry, nodes } = notesFile;
        return [
            ...(fileEntry === undefined
                ? []
                : [{ id: file, texts: fileEntry }]),
            ...[...nodes].map(([id, texts]) => ({ id, texts })),
        ];
    });
}

/**
 * Each text of a note with the field name a finding shows, such as `rules[0]`.
 */
function listFields(texts: NoteTextsType): Array<[string, string]> {
    return [
        ["summary", texts.summary],
        ...Object.entries(texts.inputs ?? {}).map(
            ([name, text]): [string, string] => [`inputs.${name}`, text],
        ),
        ["outputs", texts.outputs ?? ""],
        ...texts.rules.map((text, index): [string, string] => [
            `rules[${index}]`,
            text,
        ]),
    ];
}
