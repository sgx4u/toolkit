/** Why a node is in one of the three lists. */
export type NoteIssueReasonType =
    | "no note"
    | "empty summary"
    | "facts changed"
    | "body changed"
    | "file changed"
    | "source file deleted"
    | "node removed";

/** One node in a list, with why it is there. */
export type NoteIssueType = {
    /** A node id, a file path, `dir:<folder>`, or `project:root`. */
    id: string;
    reason: NoteIssueReasonType;
};

/** The three lists `update` prints and `check` fails on, each sorted by id. */
export type NotesReportType = {
    missing: NoteIssueType[];
    stale: NoteIssueType[];
    orphan: NoteIssueType[];
};
