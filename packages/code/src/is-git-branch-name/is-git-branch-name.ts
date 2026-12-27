/**
 * Reports whether `name` can be the name of a git branch.
 *
 * The answer is that of `git check-ref-format --branch` for a name written
 * out. A name is not allowed when it is empty, is `HEAD`, starts with `-`
 * or `/`, ends with `/` or `.`, holds `..`, `//` or `@{`, holds a space, an
 * ASCII control character or one of `~^:?*[\`, or has a part between `/` that
 * starts with `.` or ends with `.lock`. A name that passes is never read as
 * an option by git. It can still clash with a branch that exists, and a name
 * git allows may need quotes in a shell. Nothing throws.
 *
 * @example
 * isGitBranchName("feature/login") // true
 * isGitBranchName("-delete") // false
 * isGitBranchName("fix: login") // false
 */
export function isGitBranchName(name: string): boolean {
    if (name === "HEAD" || name.startsWith("-")) return false;
    // git refuses the ASCII control characters only, so `\p{Cc}` is too wide.
    // eslint-disable-next-line no-control-regex
    const hasRefused = /\.\.|@\{|[\u0000- ~^:?*[\\\u007F]/u.test(name);
    if (name.endsWith(".") || hasRefused) return false;

    // An empty part is a leading, ending or doubled `/`, or an empty name.
    return name
        .split("/")
        .every(
            (part) =>
                part !== "" && !part.startsWith(".") && !part.endsWith(".lock"),
        );
}
