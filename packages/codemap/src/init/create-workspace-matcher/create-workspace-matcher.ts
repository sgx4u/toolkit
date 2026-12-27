import { createGlobMatcher } from "@sgx4u/code";

/**
 * Makes a function that says whether a folder belongs to a workspace, by the
 * globs package managers use. A leading `!` leaves folders out, whatever the
 * order.
 */
export function createWorkspaceMatcher(
    globs: readonly string[],
): (folder: string) => boolean {
    const patterns = globs.map((glob) =>
        glob.replace(/^(!?)\.\//u, "$1").replace(/\/$/u, ""),
    );
    const included = patterns.filter((pattern) => !pattern.startsWith("!"));
    if (included.length === 0) return () => false;

    // In a list the last pattern that matches counts, so exclusions go last.
    const excluded = patterns.filter((pattern) => pattern.startsWith("!"));

    return createGlobMatcher({
        pattern: [...included, ...excluded],
        dot: true,
    });
}
