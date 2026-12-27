/**
 * Reports whether text is JSON.
 *
 * Any JSON value is accepted: an object, an array, a string, a number,
 * `true`, `false` or `null`. Surrounding JSON whitespace is allowed.
 * Text that `JSON.parse` cannot read, including empty text, a trailing
 * comma and a single-quoted string, gives `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isJson('{"ok":true}') // true
 * isJson("[1, 2]") // true
 * isJson("null") // true
 * isJson("{ok:true}") // false
 */
export function isJson(text: string): boolean {
    try {
        JSON.parse(text);
        return true;
    } catch {
        return false;
    }
}
