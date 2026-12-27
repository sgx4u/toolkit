/** The hashes `ack` stamped on a note when the note was reviewed. */
export type ReviewedHashesType = {
    facts?: string;
    body?: string;
    file?: string;

    /** The hash of the note's own words, not of the code. */
    text?: string;
};

/** One note on a file or a declaration. */
export type NoteEntryType = {
    /** Empty when the note has none yet. */
    summary: string;

    /** What each input means, by input name. */
    inputs: Readonly<Record<string, string>>;

    /** What comes back. */
    outputs: string;

    /** Business rules, one sentence each. */
    rules: readonly string[];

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
    rules: readonly string[];
};

/** The note on the project. */
export type ProjectNotesType = {
    kind: "project";
    summary: string;
    rules: readonly string[];

    /** What each package does, by package id; only the packages the note lists. */
    packages: ReadonlyArray<{ id: string; summary: string }>;

    /** The named colour groups of the map, and the node ids each one covers. */
    layers: ReadonlyArray<{ name: string; nodes: readonly string[] }>;
};

/** One notes file, as the tool reads it. */
export type NotesFileType =
    SourceNotesType | FolderNotesType | ProjectNotesType;
