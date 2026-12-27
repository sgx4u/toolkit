import { splitByLinks } from "@sgx4u/string";
import { escapeHtml } from "../escape-html/escape-html.js";
import { writeLinkAttributes } from "../utils/link-attributes.util.js";
import type { LinkifyTextArgumentsType } from "./linkify-text.type.js";

/**
 * Turns plain text into safe HTML with its web and email addresses as links.
 *
 * The call takes the text or one arguments object. All of the text is escaped,
 * so markup in it shows as letters, and it is safe as the content of an
 * element. Line breaks stay as they are; `white-space: pre-wrap` shows them.
 *
 * The addresses are the ones `splitByLinks` of `@sgx4u/string` finds: a web
 * address that starts with `http://`, `https://` or `www.`, and an email
 * address, which gets a `mailto:` link. A `www.` address is linked with
 * `https://` before it. Sentence punctuation and unmatched brackets stay
 * outside the link, and a web address also ends at `。，！？；：、` inside the text.
 * An address with no path ends with its domain, even when text follows without
 * a space. No other scheme is linked, and neither is `localhost`, an IP address
 * or an address with a password. A web address with an international domain is
 * linked as written, so a look-alike name stays a look-alike. An email address
 * with an international domain stays as text. Nothing throws and no input is
 * mutated.
 *
 * @example
 * linkifyText("See https://a.com/?x=1&y=2.") // 'See <a href="https://a.com/?x=1&amp;y=2">https://a.com/?x=1&amp;y=2</a>.'
 * linkifyText("www.example.com") // '<a href="https://www.example.com">www.example.com</a>'
 * linkifyText("看 https://a.com。然后") // '看 <a href="https://a.com">https://a.com</a>。然后'
 * linkifyText("<b> ada@example.com") // '&lt;b&gt; <a href="mailto:ada@example.com">ada@example.com</a>'
 * linkifyText({ text: "https://a.com", target: "_blank" }) // '<a href="https://a.com" target="_blank" rel="noopener noreferrer">https://a.com</a>'
 * @see {@link linkifyHtml} Links the addresses in text that is already HTML.
 * @see {@link escapeHtml} Escapes text without links.
 * @see {@link sanitizeHtml} Cleans text that is already HTML.
 */
export function linkifyText(input: string | LinkifyTextArgumentsType): string {
    const { text, target, rel }: LinkifyTextArgumentsType =
        typeof input === "string" ? { text: input } : input;
    const attributes = writeLinkAttributes(target, rel);
    let output = "";
    for (const part of splitByLinks(text)) {
        output +=
            part.href === undefined
                ? escapeHtml(part.text)
                : `<a href="${escapeHtml(part.href)}"${attributes}>${escapeHtml(part.text)}</a>`;
    }

    return output;
}
