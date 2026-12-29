import type { HtmlElementNodeType, HtmlNodeType } from "@sgx4u/html";
import { blockElements } from "./read-inline.js";
import type { RenderContextType } from "./render-context.js";

/** Classes highlighters put on the element that holds a line number. */
const lineNumberClassExpression =
    /(?:^|\s)(?:gutter|rouge-gutter|line-number|linenumber|lineno|linenos|ln|lnt)(?:\s|$)|-line-number(?:\s|$)/;

/** A class that marks an element as one line of code. */
const lineClassExpression = /(?:^|\s)line(?:\s|$)/;

/** Elements whose own white space a browser does not show. */
const tableParts: ReadonlySet<string> = /* @__PURE__ */ (() =>
    new Set("table thead tbody tfoot tr".split(" ")))();

/** Whether text holds nothing but line numbers. */
export function isLineNumbers(text: string): boolean {
    return /^[\s\d]*$/.test(text);
}

/**
 * The code inside an element, with the lines a browser shows: a `br`, a
 * block element, a table row and adjacent line elements each end one.
 * Elements that only number the lines are left out, and an image is its
 * alternative text.
 */
export function readCode(
    element: HtmlElementNodeType,
    context: RenderContextType,
): string {
    const parts: string[] = [];
    collectCodeText(element, context, parts);

    return parts.join("");
}

/** Adds the text of `element` to `parts`, none of which is empty. */
function collectCodeText(
    element: HtmlElementNodeType,
    context: RenderContextType,
    parts: string[],
): void {
    let previous: HtmlNodeType | undefined;
    for (const node of element.children) {
        const before = previous;
        previous = node;
        if (node.type === "text") {
            if (tableParts.has(element.name) && node.text.trim() === "") {
                continue;
            }
            if (node.text !== "") parts.push(node.text);
            continue;
        }
        if (node.type !== "element" || context.ignoredTags.has(node.name)) {
            continue;
        }
        if (node.name === "br") {
            parts.push("\n");
            continue;
        }
        if (node.name === "img") {
            const alt = node.attributes.alt ?? "";
            if (context.includeImages && alt !== "") parts.push(alt);
            continue;
        }

        const start = parts.length;
        const isBlock = blockElements.has(node.name);
        const isCell = node.name === "td" || node.name === "th";
        if (isCell) {
            // A cell stands after the one before it, on the same line.
            if (isInLine(parts)) parts.push("\t");
        } else if (isBlock || isNextLine(element, before, node)) {
            endLine(parts);
        }

        collectCodeText(node, context, parts);
        if (
            lineNumberClassExpression.test(node.attributes.class ?? "") &&
            parts.slice(start).every(isLineNumbers)
        ) {
            parts.length = start;
        } else if (isBlock && !isCell) {
            endLine(parts);
        }
    }
}

/** Whether there is text on the last line. */
function isInLine(parts: readonly string[]): boolean {
    return parts.length > 0 && !parts.at(-1)!.endsWith("\n");
}

/**
 * Whether `node` follows another element for one line with nothing between:
 * two `code` elements of a `pre`, or two elements with the class `line`.
 */
function isNextLine(
    parent: HtmlElementNodeType,
    previous: HtmlNodeType | undefined,
    node: HtmlElementNodeType,
): boolean {
    if (previous?.type !== "element") return false;
    if (parent.name === "pre" && node.name === "code") {
        return previous.name === "code";
    }

    return (
        lineClassExpression.test(node.attributes.class ?? "") &&
        lineClassExpression.test(previous.attributes.class ?? "")
    );
}

/** Ends the last line, when there is text on it. */
function endLine(parts: string[]): void {
    if (isInLine(parts)) parts.push("\n");
}
