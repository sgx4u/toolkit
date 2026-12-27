import { findAddresses } from "../utils/addresses.util.js";

/**
 * Finds email addresses in the text.
 *
 * Each result is one practical address, not everything RFC 5322 allows. The
 * local part is letters and numbers of any script and the usual punctuation,
 * with single dots between runs, and is at most 64 graphemes. The whole address
 * is at most 254 graphemes. A letter may be written with combining marks, and
 * counts once either way. The domain is ASCII labels joined by dots and ends
 * with a label of at least two letters or a punycode label. A quoted local
 * part, an IP domain and a domain without a dot are not found. An address ends
 * at the first character that cannot be in one, and one whose domain would be
 * cut short, as before `ün.de` in `ada@web.grün.de`, is left out. Two dots end
 * a domain, and so do two hyphens after its top-level label, as in
 * `a@b.com...and` or `a@b.com--thanks`. Some marks before an address are read
 * as Markdown or punctuation and are not part of it: `**`, `__`, `~~`, `{`,
 * `|`, quotes, and one `*` or `_` that closes later on the same line, as in
 * `_a@b.co (work)_`. The same marks stay when they are inside the address.
 * Nothing inside a URL that `extractUrls` finds, or inside any address written
 * with `://`, is read. Matches are returned in order and do not share a span.
 * An input with no address returns `[]`. Nothing throws and no input is
 * mutated.
 *
 * @decision A Chinese, Japanese or Korean word that touches a letter or number
 * of another script is not part of the address, as in `邮箱ada@b.co`, because
 * those languages are often written without spaces. `张三@b.co` stays whole.
 * @example
 * extractEmails("a@b.co and c@d.co") // ["a@b.co", "c@d.co"]
 * extractEmails("mail a@b.com.") // ["a@b.com"]
 * extractEmails("~~a@b.co~~") // ["a@b.co"]
 * extractEmails("邮箱ada@b.co") // ["ada@b.co"]
 * extractEmails("none") // []
 * @see {@link splitByLinks} Splits the text around the same addresses.
 * @see {@link extractUrls} Finds URLs.
 * @see {@link extractHashtags} Finds hashtags.
 * @see {@link extractMentions} Finds `@` mentions.
 */
export function extractEmails(text: string): string[] {
    return findAddresses(text, ["email"]).map((address) =>
        text.slice(address.start, address.end),
    );
}
