/** The longest type text a fact holds, marker included. */
export const MAXIMUM_TYPE_TEXT_LENGTH = 160;

const TRUNCATION_MARKER = "…";

/**
 * Makes type text short and readable for a fact.
 *
 * Drops `import("…").` qualifiers (a bare `import("…")` becomes the quoted
 * module path), collapses whitespace to single spaces, and cuts text longer
 * than 160 characters to 159 characters plus `…`.
 *
 * @param text - Type text from the checker or a type annotation.
 * @returns The readable type text, at most 160 characters.
 * @example
 * formatTypeText('import("/repo/src/a").Bookmark[]'); // "Bookmark[]"
 */
export function formatTypeText(text: string): string {
    const readable = text
        .replace(/import\((["'])[^"']*\1\)\./g, "")
        .replace(/import\((["'])([^"']*)\1\)/g, '"$2"')
        .replace(/\s+/g, " ")
        .trim();
    if (readable.length <= MAXIMUM_TYPE_TEXT_LENGTH) {
        return readable;
    }
    return `${readable.slice(0, MAXIMUM_TYPE_TEXT_LENGTH - TRUNCATION_MARKER.length)}${TRUNCATION_MARKER}`;
}
