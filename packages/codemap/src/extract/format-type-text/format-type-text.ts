/** The longest type text a fact holds, marker included. */
export const MAXIMUM_TYPE_TEXT_LENGTH = 160;

const TRUNCATION_MARKER = "…";

/** Makes type text short and readable for a fact. */
export function formatTypeText(text: string): string {
    const readable = text
        .replace(/import\((["'])[^"']*\1\)\./g, "")
        .replace(/import\((["'])([^"']*)\1\)/g, '"$2"')
        .replace(/\s+/g, " ")
        .trim();
    if (readable.length <= MAXIMUM_TYPE_TEXT_LENGTH) {
        return readable;
    }

    const cut = readable.slice(
        0,
        MAXIMUM_TYPE_TEXT_LENGTH - TRUNCATION_MARKER.length,
    );

    // The cut can leave half of an emoji, which is dropped.
    return `${cut.replace(/[\uD800-\uDBFF]$/, "")}${TRUNCATION_MARKER}`;
}
