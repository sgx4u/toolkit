import type { NotesReportType } from "../classify-notes/classify-notes.type.js";

/** What `updateNotes` did, and the three lists. */
export type UpdateNotesResultType = {
    /** Notes files the tool expects: one per source file that needs a note, per required folder, and the project. */
    files: number;

    /** Of those, how many got stubs or were created. */
    written: number;

    /** Of those, how many were left as they were. */
    kept: number;

    report: NotesReportType;
};
