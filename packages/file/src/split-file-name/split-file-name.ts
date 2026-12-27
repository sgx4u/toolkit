import type { FileNamePartsType } from "./split-file-name.type.js";

/**
 * Splits a file name before its last extension.
 *
 * The extension starts at the last `.` and keeps it, so `stem + extension` is
 * the name again. Only the last one counts: `archive.tar.gz` ends in `.gz`. A
 * name has no extension when it has no dot, ends with a dot, or starts with
 * its only dot, as `.env` does. A path may be given: a dot in a folder name is
 * not an extension, and the folders stay in the stem. Both `/` and `\` part
 * folders. The text is not checked or cleaned.
 *
 * @example
 * splitFileName("archive.tar.gz") // { stem: "archive.tar", extension: ".gz" }
 * splitFileName(".env") // { stem: ".env", extension: "" }
 * splitFileName("v1.2/README") // { stem: "v1.2/README", extension: "" }
 */
export function splitFileName(name: string): FileNamePartsType {
    const start = Math.max(name.lastIndexOf("/"), name.lastIndexOf("\\")) + 1;
    const dot = name.lastIndexOf(".");
    if (dot <= start || dot === name.length - 1) {
        return { stem: name, extension: "" };
    }

    return { stem: name.slice(0, dot), extension: name.slice(dot) };
}
