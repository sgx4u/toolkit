// Control characters up to U+001F, and `$` only where it starts a substitution.
const escapedExpression =
    /\$(?=\{)|[\\"'`<\u2028\u2029]|(?![\u007f-\u009f])\p{Cc}/gu;

const namedEscapes: Readonly<Record<string, string>> = {
    "\n": "\\n",
    "\r": "\\r",
    "\t": "\\t",
    "\b": "\\b",
    "\f": "\\f",
    "\\": "\\\\",
    '"': '\\"',
    "'": "\\'",
    "`": "\\`",
    $: "\\$",
};

/**
 * Escapes text so it can sit inside a JavaScript string literal.
 *
 * Quotes, backslashes, the controls U+0000 to U+001F, line separators, and
 * the `${` that starts a substitution in a template literal are escaped. `<`
 * is written as `\u003c`, so the result can sit in an inline `<script>`
 * without `</script>` or `<!--` ending it. The result is the literal body,
 * without the surrounding quotes. Nothing throws and no input is mutated.
 *
 * @example
 * escapeJavaScriptString('a"b') // 'a\\"b'
 * escapeJavaScriptString("a\nb") // "a\\nb"
 * escapeJavaScriptString("${a} $b") // "\\${a} $b"
 * @see {@link escapeRegExp} Escapes text for a regular expression.
 */
export function escapeJavaScriptString(text: string): string {
    return text.replace(
        escapedExpression,
        (character) =>
            namedEscapes[character] ??
            `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
    );
}
