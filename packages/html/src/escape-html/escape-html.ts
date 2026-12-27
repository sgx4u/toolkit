const htmlEscapes: Readonly<Record<string, string>> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

/**
 * Escapes the five ASCII characters that start HTML markup.
 *
 * `&` becomes `&amp;`, `<` becomes `&lt;`, `>` becomes `&gt;`, `"` becomes
 * `&quot;`, and `'` becomes `&#39;`. This is not a sanitizer. Other
 * characters, including emoji and combining marks, are copied. Nothing
 * throws and no input is mutated.
 *
 * @example
 * escapeHtml(`<a href="x">'`) // "&lt;a href=&quot;x&quot;&gt;&#39;"
 * escapeHtml("Fish & chips") // "Fish &amp; chips"
 * escapeHtml("") // ""
 * @see {@link unescapeHtml} Reverses this escape and numeric references.
 * @see {@link escapeHtmlEntities} Escapes markup and named characters.
 * @see {@link linkifyText} Escapes text and links its addresses.
 * @see {@link extractHtmlMetadata} Reads values that need escaping.
 */
export function escapeHtml(text: string): string {
    return text.replaceAll(/[&<>"']/g, (character) => htmlEscapes[character]!);
}
