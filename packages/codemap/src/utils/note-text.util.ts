import type { NoteEntryType } from "../notes/read-notes-file/read-notes-file.type.js";
import { toStableJson } from "./stable-json.util.js";

/**
 * A note's agent-written fields as one comparable text, so two notes that say
 * the same give the same text. `reviewed` is left out.
 */
export function toNoteText(entry: NoteEntryType): string {
    const { summary, inputs, outputs, rules } = entry;

    return toStableJson([summary, inputs, outputs, rules]);
}
