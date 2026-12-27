/** Text to put in the place of `start` to `end`. */
export type HtmlEditType = { start: number; end: number; text: string };

/**
 * Makes the edits, which are in order and do not overlap, and keeps the rest
 * of the text as it is.
 *
 * @example
 * applyHtmlEdits("<a>", [{ start: 2, end: 2, text: " id=x" }]) // "<a id=x>"
 */
export function applyHtmlEdits(
    html: string,
    edits: readonly HtmlEditType[],
): string {
    let output = "";
    let kept = 0;
    for (const { start, end, text } of edits) {
        output += html.slice(kept, start) + text;
        kept = end;
    }

    return output + html.slice(kept);
}
