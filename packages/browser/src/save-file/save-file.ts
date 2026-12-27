import type { SaveFileArgumentsType } from "./save-file.type.js";

/** How long the browser gets to read the data, in milliseconds. */
const readTime = 60_000;

/**
 * Saves data the page has made as a file on the computer of the user.
 *
 * It is a download as from a link, so the browser picks the folder or asks for
 * it, and does not tell whether the file was kept. Call it from a click: a
 * browser may block a download, or a second one, that nobody asked for. For a
 * file that is on a server, use a link with `download`, which does not hold the
 * whole file in memory.
 *
 * @throws {ReferenceError} Without a page, as on a server.
 * @throws {TypeError} When `data` is in shared memory, which a browser does not
 * put in a file.
 * @decision Any `Uint8Array` is taken, although its type may stand for shared
 * memory, because code commonly declares its bytes with that plain type.
 *
 * @example
 * saveFile({ data: "name,age\nAda,36\n", name: "people.csv", mimeType: "text/csv" });
 */
export function saveFile({
    data,
    name,
    mimeType,
}: SaveFileArgumentsType): void {
    const type =
        mimeType ??
        ((data instanceof Blob && data.type) || "application/octet-stream");
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
    link.href = url;
    link.download = name;
    // The link is never put in the page, so no click listener there hears it.
    link.click();
    // Too early, and a browser that still reads the data saves nothing.
    setTimeout(() => URL.revokeObjectURL(url), readTime);
}
