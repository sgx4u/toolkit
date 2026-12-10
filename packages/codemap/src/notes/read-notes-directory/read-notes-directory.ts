import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { NOTES_FILE_EXTENSION } from "../../constants/notes.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { readNotesFile } from "../read-notes-file/read-notes-file.js";
import type { NotesFileType } from "../read-notes-file/read-notes-file.type.js";
import { fromNotesRelativePath } from "../to-notes-file-path/to-notes-file-path.js";

/**
 * Reads the text of every `.yml` file under the notes folder, keyed by its
 * path relative to that folder with `/`. Links are not followed, and a
 * missing folder gives an empty map.
 *
 * @param notesDirectory - The absolute notes folder (`out.notes`).
 * @returns Each notes file's text by relative path.
 */
export async function readNotesTexts(
    notesDirectory: string,
): Promise<Map<string, string>> {
    const texts = new Map<string, string>();
    let entries;
    try {
        entries = await readdir(notesDirectory, {
            recursive: true,
            withFileTypes: true,
        });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return texts;
        }
        throw error;
    }
    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith(NOTES_FILE_EXTENSION)) {
            continue;
        }
        const filePath = path.join(entry.parentPath, entry.name);
        const relativePath = path
            .relative(notesDirectory, filePath)
            .split(path.sep)
            .join("/");
        texts.set(relativePath, await readFile(filePath, "utf8"));
    }
    return texts;
}

/**
 * Parses notes texts from `readNotesTexts`, in path order. A `.yml` file
 * that maps to no target, such as one named only `.yml`, is skipped.
 *
 * @param options - The absolute notes folder, for error messages, and the texts by relative path.
 * @returns Every notes file, sorted by relative path.
 * @throws {CodemapNotesError} When a notes file is not YAML or not a notes file.
 */
export function parseNotesTexts(options: {
    notesDirectory: string;
    texts: ReadonlyMap<string, string>;
}): NotesFileType[] {
    const { notesDirectory, texts } = options;
    return [...texts]
        .sort(([left], [right]) => compareCodeUnits(left, right))
        .flatMap(([relativePath, text]) => {
            const target = fromNotesRelativePath(relativePath);
            return target === undefined
                ? []
                : [
                      readNotesFile({
                          text,
                          notesFilePath: toNotesAbsolutePath(
                              notesDirectory,
                              relativePath,
                          ),
                          target,
                      }),
                  ];
        });
}

/**
 * Joins a notes path relative to the notes folder, with `/`, onto that folder.
 *
 * @param notesDirectory - The absolute notes folder.
 * @param relativePath - A path from `toNotesRelativePath` or `readNotesTexts`.
 * @returns The absolute path.
 */
export function toNotesAbsolutePath(
    notesDirectory: string,
    relativePath: string,
): string {
    return path.join(notesDirectory, ...relativePath.split("/"));
}
