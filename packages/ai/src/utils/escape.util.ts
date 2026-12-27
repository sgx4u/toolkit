/**
 * A `<` that can start a tag, a comment or a model's special token: one before
 * a letter, `_`, `:`, `!`, `?`, `|`, the full-width `｜` or `/`.
 */
const tagStartPattern = /<(?=[\p{L}_:!?|｜/]|\s+\/)/gu;

/** Writes each `<` that can start a tag as `&lt;`, and leaves `a < b` alone. */
export function escapeTags(text: string): string {
    return text.replace(tagStartPattern, "&lt;");
}

/** Writes a value for use inside a double-quoted tag attribute, on one line. */
export function escapeAttribute(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\r?\n|\r/g, " ");
}

/** Whether `name` can be written as a tag or attribute name. */
export function isTagName(name: string): boolean {
    return /^[A-Za-z_][\w.-]*$/.test(name);
}
