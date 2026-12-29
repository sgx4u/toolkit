import type { PromptDocumentType } from "../format-documents/format-documents.type.js";
import type {
    CitationType,
    ParseCitationsArgumentsType,
} from "./parse-citations.type.js";

/** `[2]` or `[1, 3]`. */
const markerPattern = /\[(\d{1,4}(?:[ \t]*,[ \t]*\d{1,4})*)\]/g;

/**
 * Finds the citation markers of a reply, such as `[2]` or `[1, 3]`, and the
 * documents they name.
 *
 * A number is the `index` `formatDocuments` wrote. A marker whose numbers name
 * no document has an empty `documents` list, so an invented source can be
 * removed. Markers inside fenced or inline code, Markdown links such as
 * `[1](url)` and link definitions such as `[1]: https://…`, at the start of a
 * line or indented by up to three spaces, are skipped.
 *
 * @returns One entry for each marker, in order.
 * @example
 * parseCitations({ text: "Hot [1].", documents: [{ content: "…", title: "A" }] })
 * // [{ start: 4, end: 7, numbers: [1], documents: [{ content: "…", title: "A" }] }]
 * @see {@link formatDocuments} Numbers the sources.
 */
export function parseCitations<DocumentType extends PromptDocumentType>({
    text,
    documents,
}: ParseCitationsArgumentsType<DocumentType>): CitationType<DocumentType>[] {
    const citations: CitationType<DocumentType>[] = [];
    for (const match of maskCode(text).matchAll(markerPattern)) {
        const start = match.index;
        const end = start + match[0].length;
        if (isLink(text, start, end)) continue;
        const numbers = match[1]!.split(",").map(Number);
        const named = numbers.flatMap((number) => {
            const document = documents[number - 1];

            return document === undefined ? [] : [document];
        });
        citations.push({ start, end, numbers, documents: named });
    }

    return citations;
}

/** The text with its code written as spaces, so every index stays. */
function maskCode(text: string): string {
    // A code span does not cross a blank line or the start of a list item.
    return maskFences(text)
        .split(/(\n[ \t\r]*\n|\n(?=[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]))/)
        .map(maskInlineCode)
        .join("");
}

/**
 * Blanks the fenced code blocks, an unclosed one to the end. A fence may have
 * any indentation, because one inside a list has that of its item.
 */
function maskFences(text: string): string {
    let fence: string | undefined;

    return text
        .split("\n")
        .map((line) => {
            const [, marker, info] =
                /^[ \t]*(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?(`{3,}|~{3,})(.*)\r?$/.exec(
                    line,
                ) ?? [];
            if (fence === undefined) {
                if (marker === undefined) return line;
                if (marker.startsWith("`") && info!.includes("`")) return line;
                fence = marker;
            } else if (marker?.startsWith(fence) && info!.trim() === "") {
                fence = undefined;
            }

            return " ".repeat(line.length);
        })
        .join("\n");
}

/**
 * Blanks each inline code span: a backtick run up to the next of its length. A
 * backslash before a run makes its first backtick plain text where it would
 * open a span, and does nothing inside one.
 */
function maskInlineCode(text: string): string {
    const runs = [...text.matchAll(/`+/g)];
    const byLength = new Map<number, number[]>();
    runs.forEach((run, position) => {
        const list = byLength.get(run[0].length) ?? [];
        list.push(position);
        byLength.set(run[0].length, list);
    });
    const next = new Map<number, number>();
    let result = "";
    let from = 0;
    for (let position = 0; position < runs.length; position += 1) {
        const escaped = isEscaped(text, runs[position]!.index) ? 1 : 0;
        const length = runs[position]![0].length - escaped;
        const list = byLength.get(length) ?? [];
        let at = next.get(length) ?? 0;
        while (at < list.length && list[at]! <= position) at += 1;
        next.set(length, at);
        const close = list[at];
        if (close === undefined) continue;
        const start = runs[position]!.index + escaped;
        const end = runs[close]!.index + length;
        result += text.slice(from, start) + " ".repeat(end - start);
        from = end;
        position = close;
    }

    return result + text.slice(from);
}

/** Whether an odd number of backslashes stands before `at`. */
function isEscaped(text: string, at: number): boolean {
    let from = at;
    while (text[from - 1] === "\\") from -= 1;

    return (at - from) % 2 === 1;
}

/** Whether the marker is the text of a link or a link definition. */
function isLink(text: string, start: number, end: number): boolean {
    if (text[end] === "(") return true;

    return (
        /(?:^|\n) {0,3}$/.test(text.slice(Math.max(0, start - 4), start)) &&
        /^:[ \t]*<?https?:/.test(text.slice(end, end + 20))
    );
}
