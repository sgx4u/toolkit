import { findAddresses } from "../utils/addresses.util.js";

/**
 * Finds URLs in the text.
 *
 * A URL starts with `http://`, `https://` or `www.`, has a top-level domain,
 * and has no localhost, IP host or credentials. It is returned as written, so a
 * `www.` address has no protocol. A `www.` address needs a name before its
 * top-level domain and does not continue a Latin word, a host or a path. A URL
 * ends at whitespace, a control, a hidden character such as a zero-width space,
 * a backslash, an angle bracket, a double quote or a backtick, at one of the
 * marks `。，！？；：、` of Chinese and Japanese writing, at a closing bracket such as
 * `)`, `]`, `）` or `」` that the URL did not open, and at a comma or semicolon
 * that another URL follows. The zero-width joiner and non-joiner do not end it,
 * because some scripts write them inside words. Sentence punctuation such as
 * `.` or `…` and quotes such as `”` or `»` are left off the end. So are `*`,
 * `_` and `~~` that close the same marks right before the URL, as in Markdown
 * bold, italic and struck text. So is a `}` that closes a `{` from before the
 * URL. An address with no path also ends at the first character that a domain
 * or port cannot hold, such as `*`, `'`, `{` or `—`, and where text of another
 * script follows an ASCII top-level domain, as in `https://a.com를`. A name such
 * as `abc中文.com` is whole. When more text in ASCII ends it, as in
 * `www.a.com下载setup.exe`, it ends early only after `com`, `net`, `org`, `edu`
 * or `gov`. After a `/`, such text is part of the path. Two dots end a domain,
 * so `https://a.com...then` gives `https://a.com`. Matches are returned in
 * order. An input with no URL returns `[]`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * extractUrls("See https://example.com/docs.") // ["https://example.com/docs"]
 * extractUrls("go to www.example.com!") // ["www.example.com"]
 * extractUrls("[https://a.com/x](https://a.com/y)") // ["https://a.com/x", "https://a.com/y"]
 * extractUrls("**https://example.com/docs**") // ["https://example.com/docs"]
 * extractUrls("看 https://example.com/a。然后") // ["https://example.com/a"]
 * extractUrls("none") // []
 * @see {@link splitByLinks} Splits the text around the same addresses.
 * @see {@link extractEmails} Finds email addresses.
 * @see {@link extractHashtags} Finds hashtags.
 * @see {@link extractMentions} Finds `@` mentions.
 */
export function extractUrls(text: string): string[] {
    return findAddresses(text, ["url"]).map((address) =>
        text.slice(address.start, address.end),
    );
}
