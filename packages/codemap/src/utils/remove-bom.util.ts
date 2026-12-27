/**
 * Drops the byte order mark that some editors, and Windows PowerShell 5.1,
 * put at the start of a file, which `JSON.parse` rejects.
 */
export function removeBom(text: string): string {
    return text.replace(/^\uFEFF/u, "");
}
