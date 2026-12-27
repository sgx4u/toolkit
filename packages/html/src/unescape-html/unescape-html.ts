const namedCharacters: ReadonlyMap<string, string> = new Map([
    ["amp", "&"],
    ["lt", "<"],
    ["gt", ">"],
    ["quot", '"'],
]);

/** A name or a number between `&` and `;`. No part of it can backtrack far. */
const reference = /&(amp|lt|gt|quot|#\d+|#[xX][\da-fA-F]+);/g;

/**
 * Reverses `escapeHtml` and decodes numeric character references.
 *
 * `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;` become the original
 * characters. Decimal references such as `&#65;` and hexadecimal
 * references such as `&#x41;` become that code point when it is a scalar
 * value. Every other named reference, `&apos;` included, is left unchanged,
 * and so are invalid numeric references, such as surrogates and code points
 * above `U+10FFFF`. A reference needs its semicolon.
 * Nothing throws and no input is mutated.
 *
 * @example
 * unescapeHtml("&amp;&lt;&gt;&quot;&#39;") // "&<>\"'"
 * unescapeHtml("&#65;") // "A"
 * unescapeHtml("&nbsp;") // "&nbsp;"
 * unescapeHtml("&amp") // "&amp"
 * @see {@link escapeHtml} Writes the five markup characters as references.
 * @see {@link unescapeHtmlEntities} Decodes the full HTML named set.
 */
export function unescapeHtml(text: string): string {
    return text.replaceAll(
        reference,
        (match, body: string) =>
            namedCharacters.get(body) ?? decodeNumber(body.slice(1)) ?? match,
    );
}

/** The character, or `undefined` when the number is not a scalar value. */
function decodeNumber(digits: string): string | undefined {
    const codePoint = /^x/i.test(digits)
        ? Number.parseInt(digits.slice(1), 16)
        : Number(digits);
    const isSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff;
    if (codePoint > 0x10ffff || isSurrogate) return undefined;

    return String.fromCodePoint(codePoint);
}
