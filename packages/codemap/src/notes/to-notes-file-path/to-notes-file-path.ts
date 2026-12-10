import path from "node:path";
import {
    FOLDER_NOTES_DIRECTORY,
    NOTES_FILE_EXTENSION,
    PROJECT_NOTES_FILE,
} from "../../constants/notes.constants.js";
import { isPlainRelativePath } from "../../utils/plain-relative-path.util.js";
import type { NotesTargetType } from "./to-notes-file-path.type.js";

/**
 * Where the notes of a source file, folder or the project go, relative to
 * `out.notes` with `/`: `<file>.yml`, `_folders/<folder>.yml`, or
 * `_project.yml`.
 *
 * @param target - The source file or folder (a repository-relative path), or the project.
 * @returns The notes file path relative to `out.notes`.
 * @throws {Error} When the path is not a plain repository-relative path.
 * @example
 * toNotesRelativePath({ kind: "file", file: "src/a.ts" }); // "src/a.ts.yml"
 * toNotesRelativePath({ kind: "folder", folder: "src" }); // "_folders/src.yml"
 */
export function toNotesRelativePath(target: NotesTargetType): string {
    if (target.kind === "project") {
        return PROJECT_NOTES_FILE;
    }
    const relativePath = target.kind === "file" ? target.file : target.folder;
    if (!isPlainRelativePath(relativePath)) {
        throw new Error(
            `Refusing to write notes for "${relativePath}": it is not a repository-relative path.`,
        );
    }
    return target.kind === "file"
        ? `${relativePath}${NOTES_FILE_EXTENSION}`
        : `${FOLDER_NOTES_DIRECTORY}/${relativePath}${NOTES_FILE_EXTENSION}`;
}

/**
 * The absolute path of a notes file; see `toNotesRelativePath`.
 *
 * @param options - The absolute notes folder (`out.notes`) and the target.
 * @returns The absolute notes file path.
 * @throws {Error} When the target's path is not a plain repository-relative path.
 */
export function toNotesFilePath(options: {
    notesDirectory: string;
    target: NotesTargetType;
}): string {
    const { notesDirectory, target } = options;
    return path.join(notesDirectory, ...toNotesRelativePath(target).split("/"));
}

/**
 * What a notes file is about, from its path relative to `out.notes`; the
 * reverse of `toNotesRelativePath`. A file that is not `.yml`, or whose
 * path is not plain, is not a notes file.
 *
 * @param relativePath - A path relative to `out.notes`, with `/`.
 * @returns The target, or `undefined`.
 * @example
 * fromNotesRelativePath("_folders/src/bookmarks.yml"); // { kind: "folder", folder: "src/bookmarks" }
 */
export function fromNotesRelativePath(
    relativePath: string,
): NotesTargetType | undefined {
    if (
        !relativePath.endsWith(NOTES_FILE_EXTENSION) ||
        !isPlainRelativePath(relativePath)
    ) {
        return undefined;
    }
    if (relativePath === PROJECT_NOTES_FILE) {
        return { kind: "project" };
    }
    const withoutExtension = relativePath.slice(
        0,
        -NOTES_FILE_EXTENSION.length,
    );
    const folderPrefix = `${FOLDER_NOTES_DIRECTORY}/`;
    return withoutExtension.startsWith(folderPrefix)
        ? {
              kind: "folder",
              folder: withoutExtension.slice(folderPrefix.length),
          }
        : { kind: "file", file: withoutExtension };
}
