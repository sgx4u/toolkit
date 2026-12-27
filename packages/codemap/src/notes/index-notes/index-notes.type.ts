import type { NoteEntryType } from "../read-notes-file/read-notes-file.type.js";

/** What any note can hold; a folder, project or package note has fewer fields. */
export type IndexedNoteType = Pick<NoteEntryType, "summary"> &
    Partial<NoteEntryType>;
