import { escapeHtml } from "../escape-html/escape-html.js";

/**
 * The `target` and `rel` attributes of a link, each with a space before it.
 * With a `target`, `rel` also holds `noopener noreferrer`.
 *
 * @example
 * writeLinkAttributes(undefined, "nofollow") // ' rel="nofollow"'
 */
export function writeLinkAttributes(
    target: string | undefined,
    rel: string | undefined,
): string {
    const tokens = new Set((rel ?? "").split(/\s+/).filter(Boolean));
    let attributes = "";
    if (target !== undefined) {
        attributes += ` target="${escapeHtml(target)}"`;
        tokens.add("noopener").add("noreferrer");
    }
    if (tokens.size > 0) {
        attributes += ` rel="${escapeHtml([...tokens].join(" "))}"`;
    }

    return attributes;
}
