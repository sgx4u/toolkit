/** The hashes `ack` stamped on a note, taken from the facts when the note was reviewed. */
export type ReviewedHashesType = {
    facts?: string;
    body?: string;
    file?: string;
};

/** What the tool reads from one note: its summary and its reviewed hashes. Other fields are the agent's. */
export type NoteEntryType = {
    /** Empty when the note has none yet. */
    summary: string;
    reviewed: ReviewedHashesType;
};

/** The notes of one source file. */
export type SourceNotesType = {
    kind: "file";

    /** The source file's repository path. */
    file: string;

    /** The note on the file itself, under `file:`. */
    fileEntry: NoteEntryType | undefined;

    /** The notes on the file's declarations, by node id. */
    nodes: ReadonlyMap<string, NoteEntryType>;
};

/** The note on one folder. */
export type FolderNotesType = {
    kind: "folder";

    /** The folder's repository path. */
    folder: string;

    summary: string;
};

/** The note on the project. */
export type ProjectNotesType = { kind: "project"; summary: string };

/** One notes file, as the tool reads it. */
export type NotesFileType =
    SourceNotesType | FolderNotesType | ProjectNotesType;
