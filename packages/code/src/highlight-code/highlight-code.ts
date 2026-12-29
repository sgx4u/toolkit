import type { HighlightCodeArgumentsType } from "../tokenize-code/tokenize-code.type.js";
import { scanCode } from "../utils/scan-code.util.js";

/**
 * Colours code: returns it as HTML with a class on each coloured piece.
 *
 * Put the result in `<pre class="code-block"><code>…</code></pre>`, and add
 * the CSS of a theme from `loadCodeTheme` or your own. The class is `code-`
 * and the type of the piece, such as `code-keyword`; plain text has no
 * `<span>`. The code is escaped, so the result is safe to insert, and its
 * layout is kept: nothing is indented or wrapped.
 *
 * Code that is cut off is coloured as far as it goes. A language that is not
 * listed gives the escaped code without colours.
 *
 * The colours come from the shape of the text and not from a full parser, so
 * a rare construct can get another type than the language gives it.
 *
 * @example
 * highlightCode({ code: "if (a < 1)", language: "ts" })
 * // '<span class="code-keyword">if</span> (a <span class="code-operator">&lt;</span> <span class="code-number">1</span>)'
 * @see {@link loadCodeTheme} Loads the CSS for these classes.
 * @see {@link tokenizeCode} Gives the pieces as data, line by line.
 */
export function highlightCode({
    code,
    language,
}: HighlightCodeArgumentsType): string {
    let html = "";
    let start = 0;
    for (const { type, end } of scanCode(code, language)) {
        const text = escapeCode(code.slice(start, end));
        html +=
            type === "plain"
                ? text
                : `<span class="code-${type}">${text}</span>`;
        start = end;
    }

    return html;
}

/** Escapes the characters that mean something in the text of an element. */
function escapeCode(text: string): string {
    // Few pieces hold one, and one test is quicker than three replacements.
    if (!/[&<>]/.test(text)) return text;

    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}
