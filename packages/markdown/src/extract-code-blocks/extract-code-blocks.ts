import { splitLinesKeepingBreaks } from "../utils/lines.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import type {
    CodeBlockType,
    ExtractCodeBlocksArgumentsType,
} from "./extract-code-blocks.type.js";

/**
 * Returns the fenced code blocks of Markdown text or a model reply.
 *
 * A fence is three or more backticks or tildes, read as CommonMark does: at
 * the start of a line or of a list item, with at most three spaces of indent
 * there, and that much indent is removed from each line of the code. A closing
 * fence uses the same character and is at least as long, so other fences
 * inside the block are code. The line break before the closing fence is not
 * part of `code`. An unclosed final fence still gives its code, so a cut-off
 * reply is kept. A fence after `>` in a quote is not read, nor is one in
 * indented code, an HTML block or comment, or front matter. `language` keeps
 * blocks whose tag equals that value, ignoring case. Nothing throws and no
 * input is mutated.
 *
 * The call takes the bare text or one arguments object.
 *
 * @example
 * extractCodeBlocks("```js\nconsole.log(1)\n```")
 * // [{ language: "js", info: "", code: "console.log(1)" }]
 * extractCodeBlocks("no fence") // []
 * extractCodeBlocks({ markdown: "~~~ts\n1\n~~~", language: "TS" })
 * // [{ language: "ts", info: "", code: "1" }]
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 * @see {@link escapeMarkdown} Escapes Markdown punctuation.
 * @see {@link extractHeadings} Returns the ATX and setext headings of Markdown.
 * @see {@link splitFrontMatter} Separates Markdown front matter from the body.
 * @see {@link formatCodeBlock} Writes code as a fenced block.
 * @see {@link closePartialMarkdown} Closes what a cut-off reply leaves open.
 */
export function extractCodeBlocks(
    input: string | ExtractCodeBlocksArgumentsType,
): CodeBlockType[] {
    const { markdown, language }: ExtractCodeBlocksArgumentsType =
        typeof input === "string" ? { markdown: input } : input;
    const lines = splitLinesKeepingBreaks(markdown.replace(/^\uFEFF/, ""));
    const blocks: CodeBlockType[] = [];
    const filter = language?.toLowerCase() ?? "";

    for (const block of readMarkdownBlocks(markdown).blocks) {
        if (block.kind !== "fence" || block.quoteDepth > 0) continue;
        const parsed = parseInfo(block.info);
        if (filter.length > 0 && parsed.language.toLowerCase() !== filter) {
            continue;
        }

        const code = block.segments
            .map(({ row, text }) => text + /[\r\n]*$/.exec(lines[row]!)![0])
            .join("")
            .replace(/(?:\r\n|\n|\r)$/u, "");
        blocks.push({ language: parsed.language, info: parsed.info, code });
    }

    return blocks;
}

/** Language and the rest of an info string. */
function parseInfo(info: string): { language: string; info: string } {
    const end = info.search(/[ \t]/u);
    if (end === -1) return { language: info, info: "" };

    return { language: info.slice(0, end), info: info.slice(end).trim() };
}
