/** Each run of whitespace as one space, with none at the ends. */
export function collapseSpaces(text: string): string {
    return text.replaceAll(/\s+/g, " ").trim();
}
