/**
 * How many named characters `escapeHtmlEntities` and `unescapeHtmlEntities`
 * use.
 *
 * `"xml"` is the five characters `&`, `<`, `>`, `"` and `'`. `"html4"` uses
 * the HTML 4.01 names. `"html5"` uses the full named set.
 */
export type HtmlEntityLevelType = "xml" | "html4" | "html5";
