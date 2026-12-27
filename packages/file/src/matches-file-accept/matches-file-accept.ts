import { getExtension, getMimeType } from "@sgx4u/http";
import { splitFileName } from "../split-file-name/split-file-name.js";
import type { MatchesFileAcceptArgumentsType } from "./matches-file-accept.type.js";

/**
 * Tells whether a file fits an `accept` list, as a file input reads it.
 *
 * A browser applies `accept` only in its file dialog, so use this for files
 * dropped or pasted on a page, and again on a server. One entry that fits is
 * enough:
 *
 * - `.pdf` fits a name that ends with it, so `.tar.gz` works too
 * - `image/*` fits every type that starts with `image/`
 * - `text/csv` fits that type
 *
 * Other common names of a type count as that type: `application/zip` fits a
 * file sent as `application/x-zip-compressed`, as Windows sends it. A `.csv`
 * file sent as `application/vnd.ms-excel`, which Windows with Excel does, is
 * `text/csv` too, and a `.rtf` file sent as `application/msword` is
 * `application/rtf`.
 *
 * Case does not matter, and parameters such as `charset` are ignored. When
 * the type is empty or `application/octet-stream`, which both mean that it is
 * not known, the type is taken from the extension of the name, with the table
 * of `getMimeType`. An empty list, `*` and `*\/*` allow every file. An entry
 * that is none of these forms, such as `pdf`, fits nothing.
 *
 * The name and the type come from the sender and prove nothing about the
 * content: check that with `detectFileType`.
 *
 * @example
 * matchesFileAccept({ name: "Scan.PDF", accept: "image/*,.pdf" }) // true
 * matchesFileAccept({ name: "notes.md", accept: "text/markdown" }) // true
 * matchesFileAccept({
 *     name: "site.zip",
 *     mimeType: "application/x-zip-compressed",
 *     accept: "application/zip",
 * }) // true
 * matchesFileAccept({
 *     name: "movie.mp4",
 *     mimeType: "video/mp4",
 *     accept: "image/*",
 * }) // false
 * @see {@link detectFileType} Tells what a file is from its content.
 */
export function matchesFileAccept({
    name,
    mimeType = "",
    accept,
}: MatchesFileAcceptArgumentsType): boolean {
    const entries = accept
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => entry !== "");
    if (entries.length === 0) return true;

    const fileName = name.toLowerCase();
    const type = readType(fileName, mimeType);
    const types = [type, toStandardType(type)];
    // Windows gives these the type of the Office program that opens them.
    if (type === "application/vnd.ms-excel" && fileName.endsWith(".csv")) {
        types.push("text/csv");
    }
    if (type === "application/msword" && fileName.endsWith(".rtf")) {
        types.push("application/rtf");
    }

    return entries.some((entry) => {
        if (entry === "*" || entry === "*/*") return true;
        if (entry.startsWith(".")) return fileName.endsWith(entry);
        if (entry.endsWith("/*")) {
            const prefix = entry.slice(0, -1);
            return types.some((known) => known.startsWith(prefix));
        }

        return types.includes(toStandardType(entry));
    });
}

/**
 * The media type in lower case without parameters, taken from the extension
 * when it is not known, and `""` when neither says.
 */
function readType(name: string, mimeType: string): string {
    const type = mimeType.split(";", 1)[0]!.trim().toLowerCase();
    if (type !== "" && type !== "application/octet-stream") return type;

    return getMimeType(splitFileName(name).extension) ?? type;
}

/** The name of the media type table for a type, or the type itself. */
function toStandardType(type: string): string {
    return getMimeType(getExtension(type) ?? "") ?? type;
}
