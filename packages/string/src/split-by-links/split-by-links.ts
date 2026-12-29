import { findAddresses } from "../utils/addresses.util.js";
import type { AddressKindType } from "../utils/addresses.util.js";
import { readTextArguments } from "../utils/arguments.util.js";
import type {
    SplitByLinksArgumentsType,
    SplitByLinksPartType,
} from "./split-by-links.type.js";

/**
 * Splits text into plain text and the addresses in it, ready to draw as
 * links.
 *
 * The call takes the text itself or one arguments object. Joining every
 * `text` gives the input exactly. An address is what `extractUrls`,
 * `extractEmails`, `extractMentions` and `extractHashtags` find, so sentence
 * punctuation and unmatched brackets stay in the plain text, and `@ada`
 * inside a URL is not a mention. By default only URLs and email addresses
 * are split off. The `href` of an email address has its local part encoded,
 * so it cannot add a subject or a copy to the mail. The parts are not
 * escaped for HTML. Empty text gives `[]`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * splitByLinks("See www.a.com.")
 * // [{ kind: "text", text: "See " }, { kind: "url", text: "www.a.com", href: "https://www.a.com" }, { kind: "text", text: "." }]
 * splitByLinks({ text: "hi @ada", kinds: ["mention"] })
 * // [{ kind: "text", text: "hi " }, { kind: "mention", text: "@ada" }]
 * splitByLinks("") // []
 * @see {@link extractUrls} Lists the URLs alone.
 * @see {@link extractEmails} Lists the email addresses alone.
 * @see {@link splitByMatches} Splits the text around the words of a search.
 */
export function splitByLinks(
    input: string | SplitByLinksArgumentsType,
): SplitByLinksPartType[] {
    const { text, kinds = ["url", "email"] } =
        readTextArguments<SplitByLinksArgumentsType>(input);
    const parts: SplitByLinksPartType[] = [];
    let cursor = 0;
    for (const { kind, start, end } of findAddresses(text, kinds)) {
        if (start > cursor) {
            parts.push({ kind: "text", text: text.slice(cursor, start) });
        }

        parts.push(toLinkPart(kind, text.slice(start, end)));
        cursor = end;
    }

    if (cursor < text.length) {
        parts.push({ kind: "text", text: text.slice(cursor) });
    }

    return parts;
}

/** The part for one address, with its `href` when it leads somewhere. */
function toLinkPart(kind: AddressKindType, text: string): SplitByLinksPartType {
    if (kind === "url") {
        const hasProtocol = /^https?:/iu.test(text);

        return { kind, text, href: hasProtocol ? text : `https://${text}` };
    }
    if (kind !== "email") return { kind, text };

    // `?`, `&` and `%` are legal before the `@` and would add mail headers.
    const at = text.indexOf("@");
    const local = encodeURIComponent(text.slice(0, at));

    return { kind, text, href: `mailto:${local}${text.slice(at)}` };
}
