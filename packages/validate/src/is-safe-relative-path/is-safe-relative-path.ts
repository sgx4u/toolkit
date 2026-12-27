import { isFileName } from "../is-file-name/is-file-name.js";

/**
 * Reports whether text is a relative path that cannot leave the folder it is
 * joined to.
 *
 * The check is for Windows and POSIX. The text is split on `/` and `\`.
 * Empty text, a leading separator, a drive such as `C:`, a UNC or device
 * path, any `..` segment, an empty segment from `a//b`, a segment that is
 * not `.` and fails `isFileName`, and a `%` escape that decodes to `.`,
 * `/` or `\` (`%2e`, `%2f`, `%5c`, any case, including double-encoded
 * `%252e`) give `false`. One trailing separator is allowed. The check
 * reads the text only and does not follow symbolic links. After joining,
 * resolve the result and check that it stays inside the folder. For a redirect
 * target, use {@link isSafeRedirectUrl}. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isSafeRelativePath("docs/readme.md") // true
 * isSafeRelativePath("docs\\readme.md") // true
 * isSafeRelativePath("docs/") // true
 * isSafeRelativePath("../secret") // false
 * isSafeRelativePath("a//b") // false
 * isSafeRelativePath("%2e%2e/secret") // false
 * @see {@link isFileName} Checks one path segment.
 */
export function isSafeRelativePath(text: string): boolean {
    if (/^(?:[/\\]|[a-z]:)/i.test(text) || hasForbiddenPercentEscape(text)) {
        return false;
    }

    // One trailing separator is allowed. `isFileName` refuses `` and `..`.
    return text
        .replace(/[/\\]$/, "")
        .split(/[/\\]/)
        .every((segment) => segment === "." || isFileName(segment));
}

/**
 * Whether a `%` escape, including nested encoding, decodes to `.`, `/` or
 * `\`.
 *
 * The text is read once. A decoded character stays at the end of `kept`,
 * so it can complete another escape there, such as `%2525` to `%25` to
 * `%`.
 */
function hasForbiddenPercentEscape(text: string): boolean {
    const kept: string[] = [];
    for (const character of text) {
        kept.push(character);
        while (/^%[\da-f]{2}$/i.test(kept.slice(-3).join(""))) {
            const decoded = String.fromCharCode(
                Number.parseInt(kept.splice(-3).join("").slice(1), 16),
            );
            if ("./\\".includes(decoded)) return true;

            kept.push(decoded);
        }
    }

    return false;
}
