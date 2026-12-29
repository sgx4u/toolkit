import { escapeRegExp } from "@sgx4u/string";
import { assertTagNames, createTagScanner } from "../utils/tag-scanner.util.js";
import type { TagEventType } from "../utils/tag-scanner.util.js";
import type { StripReasoningBlocksArgumentsType } from "./strip-reasoning-blocks.type.js";

/** The mark that opens a list item or a quote, with the space after it. */
const containerPattern =
    /^(?: {0,3}> ?|( {0,3}(?:[-*+]|\d{1,9}[.)]))(?: {1,4}(?! )| |$))/;

/** An opening code fence. */
const fencePattern = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/;

/** A heading, or a line of rule or underline characters. */
const headingPattern = /^ {0,3}(?:#{1,6}(?: |$)|[-=_*]{3,} *$)/;

/** Quotes and lists nested deeper than this are read as text. */
const maxDepth = 50;

/** The lines of one code block, as positions in the text. */
type CodeRangeType = { start: number; end: number; isUnclosed: boolean };

/**
 * Removes the thinking blocks of a model's reply before it is shown.
 *
 * The opening tag of a name, such as `<think>`, opens a block, and only the
 * closing tag of the same name closes it, so other tags inside are reasoning
 * too. A block is removed with its tags, and one that is never closed is
 * removed to the end. Once a block has closed and answer text has followed it,
 * the rest of the reply is the answer and is kept as it is, later tags
 * included.
 *
 * Some servers put the opening tag in the prompt. So a reply that does not
 * start with an opening tag loses everything up to its first lone closing tag:
 * one with no opening tag of its name before it, and no closed block before it
 * or around it.
 *
 * A tag alone in backticks, such as `` `</think>` ``, is a mention and is not
 * read. Neither are the tags of a code block that comes before any other tag,
 * fenced or indented, also in a list item or a quote, as CommonMark reads it.
 * One exception: a closing tag in a fence that is still open where the text
 * ends is read, so reasoning with an unfinished fence is not shown. A later
 * fence in the answer can close it; then, as CommonMark reads it, the tag
 * between them is code and the reasoning stays.
 *
 * When something is removed, the white space at the start of the result is
 * removed too; otherwise the text comes back as it is. The form of a tag is
 * the one `parseTaggedOutput` reads, so an opening tag of more than 500
 * characters is not read.
 *
 * @throws {@link RangeError} When a name in `tags` is not a tag name.
 * @example
 * stripReasoningBlocks({ text: "<think>2+2</think>\n4" }) // "4"
 * stripReasoningBlocks({ text: "2+2</think>4" }) // "4"
 * stripReasoningBlocks({ text: "<think>a</think>Use <think> tags." }) // "Use <think> tags."
 * @see {@link createTaggedOutputStream} Splits a streamed reply; it reads
 * every block, also behind answer text and in code.
 */
export function stripReasoningBlocks({
    text,
    tags = ["think", "thinking", "reasoning"],
}: StripReasoningBlocksArgumentsType): string {
    assertTagNames("stripReasoningBlocks", tags);
    const names = tags.map((tag) => escapeRegExp(tag)).join("|");
    const mentions = findMentions(text, names);
    const from = findAnswerStart(text, tags, names, mentions);
    let result = "";
    let isRemoved = from > 0;
    let hasClosed = isRemoved;
    let isAnswer = false;
    for (const event of readTags(text, tags, mentions, from)) {
        if (isAnswer) {
            result += event.type === "text" ? event.text : event.raw;
        } else if (event.type === "open") {
            isRemoved = true;
        } else if (event.type === "close") {
            hasClosed = true;
        } else if (event.type === "text" && event.tag === undefined) {
            result += event.text;
            isAnswer = hasClosed && event.text.trim() !== "";
        }
    }

    return isRemoved ? result.trimStart() : result;
}

/** Where the `<` of each tag that is written as code stands. */
function findMentions(text: string, names: string): Set<number> {
    const mentions = new Set<number>();
    const quoted = new RegExp(`\`<(?=/?(?:${names})>\`)`, "g");
    for (const { index } of text.matchAll(quoted)) mentions.add(index + 1);
    const blocks = findCodeBlocks(text);
    let next = 0;
    const tag = new RegExp(`<(?=/?(?:${names})[\\s>])`, "g");
    for (const { index } of text.matchAll(tag)) {
        if (mentions.has(index)) continue;
        while (next < blocks.length && blocks[next]!.end <= index) next += 1;
        const block = blocks[next];
        // The first tag outside code ends the search.
        if (block === undefined || block.start > index) break;
        if (!(block.isUnclosed && text[index + 1] === "/")) mentions.add(index);
    }

    return mentions;
}

/** The fenced and indented code blocks of Markdown, in order. */
function findCodeBlocks(text: string): CodeRangeType[] {
    const blocks: CodeRangeType[] = [];
    // The width of each open list item, and 0 for each open quote.
    let containers: number[] = [];
    let fence:
        { mark: string; depth: number; block: CodeRangeType } | undefined;
    let isParagraph = false;
    let start = 0;
    for (const line of text.split("\n")) {
        const end = start + line.length;
        const spaced = line.replace(/\r$/, "").replaceAll("\t", "    ");
        const matched = matchContainers(spaced, containers);
        const { depth } = matched;
        let { rest } = matched;
        if (fence !== undefined && depth >= fence.depth) {
            fence.block.end = end;
            const close = /^ {0,3}(`{3,}|~{3,}) *$/.exec(rest)?.[1];
            if (close?.startsWith(fence.mark)) {
                fence.block.isUnclosed = false;
                fence = undefined;
            }
        } else {
            // The end of its list item or quote closes a fence.
            if (fence !== undefined) fence.block.isUnclosed = false;
            fence = undefined;
            const opened: number[] = [];
            let match = containerPattern.exec(rest);
            while (match !== null && depth + opened.length < maxDepth) {
                const marker = match[1];
                opened.push(
                    marker === undefined
                        ? 0
                        : Math.max(match[0].length, marker.length + 1),
                );
                rest = rest.slice(match[0].length);
                match = containerPattern.exec(rest);
            }

            const mark = fencePattern.exec(rest)?.[1];
            const isBlank = rest.trim() === "";
            const isHeading = headingPattern.test(rest);
            // Any other line goes on with a paragraph, also out of its quote.
            if (
                !isParagraph ||
                opened.length > 0 ||
                mark !== undefined ||
                isBlank ||
                isHeading
            ) {
                containers = [...containers.slice(0, depth), ...opened];
                const isIndented = !isBlank && rest.startsWith("    ");
                const block = { start, end, isUnclosed: mark !== undefined };
                if (mark !== undefined || isIndented) blocks.push(block);
                if (mark !== undefined) {
                    fence = { mark, depth: containers.length, block };
                }

                isParagraph = !(mark || isIndented || isBlank || isHeading);
            }
        }

        start = end + 1;
    }

    return blocks;
}

/** A line without the marks of the list items and quotes it goes on. */
function matchContainers(
    line: string,
    containers: readonly number[],
): { rest: string; depth: number } {
    const isBlank = line.trim() === "";
    let rest = line;
    let depth = 0;
    for (const width of containers) {
        if (width === 0) {
            const quote = /^ {0,3}> ?/.exec(rest);
            if (quote === null) break;
            rest = rest.slice(quote[0].length);
        } else if (!isBlank) {
            if (rest.length - rest.trimStart().length < width) break;
            rest = rest.slice(width);
        }

        depth += 1;
    }

    return { rest, depth };
}

/**
 * Where the text goes on after the closing tag of a block the prompt opened,
 * or 0.
 */
function findAnswerStart(
    text: string,
    tags: readonly string[],
    names: string,
    mentions: ReadonlySet<number>,
): number {
    const opening = new RegExp(`^\\s*<(?:${names})[\\s>]`).exec(text);
    if (opening && !mentions.has(opening[0].indexOf("<"))) return 0;

    let first: { at: number; end: number } | undefined;
    for (const tag of tags) {
        const closing = `</${tag}>`;
        let at = text.indexOf(closing);
        while (mentions.has(at)) at = text.indexOf(closing, at + 1);
        if (at === -1 || (first && first.at < at)) continue;
        const before = readTags(text.slice(0, at), [tag], mentions);
        if (!before.some((event) => event.type === "open")) {
            first = { at, end: at + closing.length };
        }
    }

    return first && first.at < findClosedBlock(text, tags, mentions)
        ? first.end
        : 0;
}

/** Where the first closed block starts, or the length of the text. */
function findClosedBlock(
    text: string,
    tags: readonly string[],
    mentions: ReadonlySet<number>,
): number {
    let length = 0;
    let start = 0;
    for (const event of readTags(text, tags, mentions)) {
        if (event.type === "close") return start;
        if (event.type === "open") start = length;
        length += (event.type === "text" ? event.text : event.raw).length;
    }

    return text.length;
}

/** The events of a text from `from`, the mentioned tags read as text. */
function readTags(
    text: string,
    tags: readonly string[],
    mentions: ReadonlySet<number>,
    from = 0,
): TagEventType[] {
    const scanner = createTagScanner(tags, (at) => mentions.has(from + at));

    return [...scanner.push(text.slice(from)), ...scanner.end()];
}
