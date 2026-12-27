import { readLlmValue } from "../utils/llm-value.util.js";

/**
 * Returns strict, compact JSON text for what a model wrote.
 *
 * It takes the value out of prose or a code fence and repairs the ordinary
 * mistakes: single or smart quotes, quotes inside a text that are not escaped,
 * unquoted keys, missing and trailing commas, `//` and block comments, `True`,
 * `False`, `None`, `NaN`, `Infinity`, `undefined` and missing closers. It also
 * reads JSON whose quotes are all escaped, such as `{\"a\":1}`, a value of a
 * key in backticks, texts joined with `+` between spaces, and a `...` or `…`
 * that stands for more items after at least one. A number at the very end of an
 * open object or array is left out, because it may have been cut. A `...` in
 * the place of a value or of the first item is not repaired. A number with a
 * leading zero, such as the zip code `02134`, becomes the text `"02134"`, so no
 * digit is lost. The numbers `.5` and `5.` are read too. No part of a broken
 * value is returned, as {@link extractJson} describes.
 *
 * A quote after a value that starts no item, such as the one of `6'`, is not
 * repaired, and neither is a key with a quote missing, doubled or of another
 * kind at one end, such as `{"a: 1}`.
 *
 * A quote inside a text that a `,`, `:`, `}` or `]` follows is taken as the end
 * of the text, so such a value may not be read.
 *
 * On one line, not every missing comma after a text in an array is added: a
 * number or a literal there needs `,`, `]` or a quoted text after it, and an
 * object or array needs to open with a quote or a bracket. Otherwise it may be
 * read as a part of the text, so that `["see "x" [sic] here"]` stays one text.
 * After a text with a quote that is not escaped, on any line, a missing comma is
 * added only before an item that starts with a quote. None is added before a
 * number or a literal that a comment follows.
 *
 * An escape that JSON does not have, such as `\d` or `\U`, keeps its backslash,
 * and so does a `\u` without four hex digits, so a regular expression or a
 * Windows path keeps those parts. `\b`, `\f`, `\n`, `\r` and `\t` are read as
 * JSON reads them.
 *
 * `__proto__` keys are dropped. Text that holds no readable value returns
 * `undefined`. An integer beyond `Number.MAX_SAFE_INTEGER`, such as a 64-bit
 * id, is rounded without any sign.
 *
 * @example
 * repairJson("{name: 'Ada', tags: ['x',],}"); // '{"name":"Ada","tags":["x"]}'
 * repairJson("[True, None"); // "[true,null]"
 * repairJson('{"zip": 02134}'); // '{"zip":"02134"}'
 * repairJson('{"tags": ["a", ...]}'); // '{"tags":["a"]}'
 * repairJson(String.raw`{'re': '\d+'}`); // String.raw`{"re":"\\d+"}`
 * repairJson("hello world"); // undefined
 * @see {@link parseLlmJson}
 * @see {@link extractJson}
 * @see {@link findJsonError}
 */
export function repairJson(text: string): string | undefined {
    const read = readLlmValue(text);

    return read && JSON.stringify(read.value);
}
