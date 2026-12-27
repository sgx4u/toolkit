/** What a notes file is about: a source file, a folder, or the project. */
export type NotesTargetType =
    | { kind: "file"; file: string }
    | { kind: "folder"; folder: string }
    | { kind: "project" };
