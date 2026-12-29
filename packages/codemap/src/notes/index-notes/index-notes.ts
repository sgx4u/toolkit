import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { NotesFileType } from "../read-notes-file/read-notes-file.type.js";
import type { IndexedNoteType } from "./index-notes.type.js";

/** Finds every note by the id of the node it is about. */
export function indexNotes(
    notes: readonly NotesFileType[],
): Map<string, IndexedNoteType> {
    const byId = new Map<string, IndexedNoteType>();
    for (const notesFile of notes) {
        if (notesFile.kind === "file") {
            if (notesFile.fileEntry !== undefined) {
                byId.set(notesFile.file, notesFile.fileEntry);
            }

            for (const [id, entry] of notesFile.nodes) {
                byId.set(id, entry);
            }
        } else if (notesFile.kind === "folder") {
            byId.set(`${FOLDER_NODE_ID_PREFIX}${notesFile.folder}`, notesFile);
        } else {
            byId.set(PROJECT_NODE_ID, notesFile);
            for (const entry of notesFile.packages) {
                byId.set(entry.id, entry);
            }
        }
    }

    return byId;
}
