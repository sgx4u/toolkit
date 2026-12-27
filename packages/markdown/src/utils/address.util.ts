/** Where a bare address starts. */
const start = "(?:(?<![a-z])https?://|(?<![a-z\\d./-])www\\.)";

/** The characters that no bare address holds. */
const stops =
    "\\s<>`“”«»‹›…\\u3000-\\u303f\\uff00-\\uff0f\\uff1a-\\uff20\\u060c\\u061b\\u061f\\u06d4\\u0964\\u0965";

/**
 * A domain that Chinese, Japanese, Korean or Thai text follows without a
 * space, unless that text is a label of a longer domain.
 */
const gluedHost =
    "(?:[a-z\\d-]+\\.)*[a-z]{2,}(?=[\\p{sc=Han}\\p{sc=Hira}\\p{sc=Kana}\\p{sc=Hang}\\p{sc=Thai}])(?![\\p{L}\\p{N}-]*(?<!www)\\.[a-z]{2})";

/**
 * The punctuation that is not part of an address it ends, written for a
 * character class.
 */
export const addressPunctuation: string = ".,:;!?'\"‘’\\\\";

/**
 * The source of a pattern, for the `u` flag, for an `http`, `https` or `www.`
 * address in plain text. It ends before a space, `<`, `>`, a backtick, a
 * curly double quote, a guillemet, `…`, full-width punctuation, an Arabic or
 * Devanagari comma, question mark or full stop, such as `।`, or text of
 * {@link gluedHost}. The match may end with punctuation or a bracket that the
 * caller takes off.
 */
export const textAddressSource: string = /* @__PURE__ */ (() =>
    `${start}(?:${gluedHost}|[^${stops}]+)`)();

/**
 * The same for an address in Markdown, whose `_`, `*` and `~` are not markup.
 * A square bracket ends it too, and the punctuation, `)` and markers at its
 * end are not part of it.
 */
export const bareAddressSource: string = /* @__PURE__ */ (() =>
    `${start}(?:${gluedHost}|[^${stops}[\\]]*[^${stops}[\\]${addressPunctuation}*_~)])`)();

/**
 * The source of a pattern for an address that becomes a link: everything up to
 * what ends an address or a square bracket. The caller takes the punctuation
 * off the end, as GitHub does.
 */
export const linkAddressSource: string = /* @__PURE__ */ (() =>
    `${start}(?:${gluedHost}|[^${stops}[\\]]+)`)();

/**
 * The address with its parentheses percent-encoded when one has no partner,
 * which would end a link early.
 *
 * @example
 * encodeUnpairedParentheses("a(b)") // "a(b)"
 * encodeUnpairedParentheses("a)") // "a%29"
 */
export function encodeUnpairedParentheses(url: string): string {
    let open = 0;
    for (const character of url) {
        if (character === "(") open += 1;
        if (character === ")") open -= 1;
        if (open < 0) break;
    }

    return open === 0 ? url : url.replaceAll("(", "%28").replaceAll(")", "%29");
}
