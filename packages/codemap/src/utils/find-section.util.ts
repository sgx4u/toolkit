/**
 * Finds a section of a docs page: from its `<h2 id="…">` heading to the next
 * `<h2`, or to the end.
 */
export function findSection(
    markdown: string,
    id: string,
): { start: number; end: number } | undefined {
    for (const heading of markdown.matchAll(
        /<h2\b[^>]*\bid="([^"]*)"[^>]*>/gu,
    )) {
        if (heading[1] === id) {
            const next = markdown.indexOf("<h2", heading.index + 3);
            return {
                start: heading.index,
                end: next === -1 ? markdown.length : next,
            };
        }
    }

    return undefined;
}
