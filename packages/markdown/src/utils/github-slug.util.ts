/**
 * What GitHub drops from a heading: everything but letters, marks, decimal
 * digits, connectors such as `_`, spaces and hyphens. A number that is no
 * digit, such as `\u00bd` or `\u00b2`, is dropped too.
 */
const githubSlugDropExpression = /[^\p{Alphabetic}\p{M}\p{Nd}\p{Pc} -]/gu;

/**
 * The GitHub slug of heading text, without uniqueness suffixes.
 *
 * Letters are lower-cased, the characters GitHub drops are removed, and spaces become `-`.
 *
 * @example
 * slugGithubHeading("Hello, World!") // "hello-world"
 */
export function slugGithubHeading(text: string): string {
    return text
        .toLowerCase()
        .replace(githubSlugDropExpression, "")
        .replaceAll(" ", "-");
}

/**
 * The next unique GitHub anchor for `text`, matching `GithubSlugger`.
 *
 * A repeated slug gets `-1`, `-2` and so on. A later heading whose own slug
 * is already one of those suffixes gets the next free suffix, so the anchors
 * never collide.
 *
 * @example
 * const seen = new Map();
 * uniqueGithubAnchor("Hello", seen) // "hello"
 * uniqueGithubAnchor("Hello", seen) // "hello-1"
 */
export function uniqueGithubAnchor(
    text: string,
    occurrences: Map<string, number>,
): string {
    const original = slugGithubHeading(text);
    let result = original;
    while (occurrences.has(result)) {
        const next = (occurrences.get(original) ?? 0) + 1;
        occurrences.set(original, next);
        result = `${original}-${String(next)}`;
    }

    occurrences.set(result, 0);

    return result;
}
