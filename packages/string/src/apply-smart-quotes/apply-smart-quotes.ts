/**
 * Turns ASCII quotes, dashes and dots into typographic punctuation, as
 * SmartyPants does.
 *
 * `"x"` becomes `“x”`, `'x'` becomes `‘x’`, and an apostrophe inside or after a
 * word (`don't`, `the 90's`, `'90s`, `class of '99`) becomes `’`. An apostrophe
 * after `...` or `…` and before a letter is a closing quote, as in `Wait…’tis`.
 * A word character is a letter, mark, digit or `_` of any script. As in
 * SmartyPants, a leading `"` or `'` is a closing quote when the next character
 * is punctuation that no word character follows, so `""` becomes `””`, while
 * `"-foo"` becomes `“-foo”`. `_` does not count as that punctuation, so
 * `"_foo_"` becomes `“_foo_”`. `---` becomes `—`, `--` becomes `–`, and `...`
 * becomes `…`. Already typographic text is unchanged, so the function is
 * idempotent. Backtick quotes are left as they are. SmartyPants turns `''` into
 * a closing double quote; this function curls the two apostrophes. HTML tags
 * are not skipped. {@link normalizePunctuation} of the result turns quotes and
 * the ellipsis back into ASCII, but an em dash or en dash becomes `-`, so `---`
 * does not come back. Nothing throws and no input is mutated.
 *
 * @example
 * applySmartQuotes('"Hello," she said.') // "“Hello,” she said."
 * applySmartQuotes("don't -- wait...") // "don’t – wait…"
 * applySmartQuotes("“already”") // "“already”"
 * @see {@link normalizePunctuation} Turns typographic punctuation into ASCII.
 */
export function applySmartQuotes(text: string): string {
    return educateQuotes(
        text
            .replaceAll("---", "—")
            .replaceAll("--", "–")
            .replaceAll("...", "…"),
    );
}

/**
 * Curls straight quotes as SmartyPants does, including a leading quote
 * before punctuation.
 */
function educateQuotes(text: string): string {
    let result = text;
    // `[\p{L}\p{M}\p{N}_]` is what `\w` is for ASCII only. The punctuation
    // of a leading quote leaves out `_`, which belongs to a word.
    result = result.replace(
        /^'(?=[!"#$%&'()*+,\-./:;<=>?@[\\\]^`{|}~](?![\p{L}\p{M}\p{N}_]))/u,
        "’",
    );
    result = result.replace(
        /^"(?=[!"#$%&'()*+,\-./:;<=>?@[\\\]^`{|}~](?![\p{L}\p{M}\p{N}_]))/u,
        "”",
    );
    result = result.replace(/"'(?=[\p{L}\p{M}\p{N}_])/gu, "“‘");
    result = result.replace(/'"(?=[\p{L}\p{M}\p{N}_])/gu, "‘“");
    result = result.replace(
        /'(?=\d\d(?:'?s)?(?![\p{L}\p{M}\p{N}_%]|[.,]\d|'(?![\p{L}\p{M}\p{N}_])))/gu,
        "’",
    );
    result = result.replace(/([\s—–])'(?=[\p{L}\p{M}\p{N}_])/gu, "$1‘");
    result = result.replace(/([^\s[{(-])'/g, "$1’");
    result = result.replace(/'(?=\s|s(?![\p{L}\p{M}\p{N}_]))/gu, "’");
    result = result.replace(/'/g, "‘");
    result = result.replace(/([\s—–])"(?=[\p{L}\p{M}\p{N}_])/gu, "$1“");
    result = result.replace(/([^\s[{(-])"/g, "$1”");
    result = result.replace(/"(?=\s)/g, "”");
    result = result.replace(/"/g, "“");

    return result;
}
