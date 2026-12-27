import { escapeTags } from "../utils/escape.util.js";

/**
 * Makes the tags and code fences of a text harmless, for user text placed
 * straight into a prompt.
 *
 * A `<` that can start a tag or a special token is written `&lt;`, and each
 * backtick or tilde of a run of three or more as `&#96;` or `&#126;`. Other
 * text stays as it is. This lowers the risk of prompt injection and does not
 * remove it.
 *
 * @example
 * escapePromptDelimiters("``` <system> a < b") // "&#96;&#96;&#96; &lt;system> a < b"
 * @see {@link wrapUntrustedText} Puts text inside a tag.
 */
export function escapePromptDelimiters(text: string): string {
    return escapeTags(text).replace(/`{3,}|~{3,}/g, (fence) =>
        (fence.startsWith("`") ? "&#96;" : "&#126;").repeat(fence.length),
    );
}
