import { findAddresses } from "../utils/addresses.util.js";

/**
 * Finds `@` mentions in the text.
 *
 * A mention is `@` plus letters, combining marks, digits and underscores, and a
 * mark does not come first. The `@` is included in the result. A zero-width
 * joiner or non-joiner inside the name belongs to it. An `@` right after a
 * letter, mark or digit, or after `_`, `.`, `+` or `-`, may continue an email
 * address and is skipped, so `user@example.com` holds no mention. After a
 * Chinese, Japanese or Korean word it is skipped only when a domain follows, as
 * in `張三@example.com`. An `@` inside a URL is part of that URL. Matches are
 * returned in order. An input with no mention returns `[]`. Nothing throws and
 * no input is mutated.
 *
 * @decision A mention may touch a Chinese, Japanese or Korean word before it,
 * because those languages are often written without spaces.
 * @example
 * extractMentions("hi @ada and @bob") // ["@ada", "@bob"]
 * extractMentions("user@example.com") // []
 * extractMentions("https://a.com/@ada") // []
 * extractMentions("こんにちは@ada") // ["@ada"]
 * extractMentions("none") // []
 * @see {@link splitByLinks} Splits the text around the same addresses.
 * @see {@link extractHashtags} Finds hashtags.
 * @see {@link extractEmails} Finds email addresses.
 * @see {@link extractUrls} Finds URLs.
 */
export function extractMentions(text: string): string[] {
    return findAddresses(text, ["mention"]).map((address) =>
        text.slice(address.start, address.end),
    );
}
