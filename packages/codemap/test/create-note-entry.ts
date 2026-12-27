import type { NoteEntryType } from "../src/notes/read-notes-file/read-notes-file.type.js";

/**
 * Builds a note entry for a test: every field empty unless given.
 *
 * @param fields - The fields the test cares about.
 * @returns The whole entry, as `readNotesFile` gives it.
 */
export function createNoteEntry(
    fields: Partial<NoteEntryType> = {},
): NoteEntryType {
    return {
        summary: "",
        inputs: {},
        outputs: "",
        rules: [],
        reviewed: {},
        ...fields,
    };
}
