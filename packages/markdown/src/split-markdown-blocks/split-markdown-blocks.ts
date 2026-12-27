import { splitLinesKeepingBreaks } from "../utils/lines.util.js";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";

/**
 * Cuts a Markdown document into its top-level blocks: headings, paragraphs,
 * lists, tables, quotes, code and HTML.
 *
 * Use it to render a reply that is still arriving. Every block but the last
 * ones stays the same while text is added, so a view can keep what it has
 * drawn for them and draw only the end again. A whole list is one block, code
 * with empty lines in it too, and so is front matter at the start. The empty
 * lines after a block belong to it, and those at the start to the first one,
 * so the blocks joined give the document back. Empty text returns `[]`.
 *
 * A link written as `[text][label]` finds its definition only when both are
 * rendered together. Nothing throws and no input is mutated.
 *
 * @example
 * splitMarkdownBlocks("# Title\n\nHello.\n\n- a\n- b\n")
 * // ["# Title\n\n", "Hello.\n\n", "- a\n- b\n"]
 * @see {@link closePartialMarkdown} Closes the marks that the last block leaves open.
 * @see {@link normalizeMarkdownMath} Rewrites LaTeX delimiters for a renderer.
 * @see {@link splitMarkdownSections} Cuts a document at its headings.
 */
export function splitMarkdownBlocks(markdown: string): string[] {
    const lines = splitLinesKeepingBreaks(markdown);
    if (lines.length === 0) return [];

    const [, ...starts] = readMarkdownBlocks(markdown).starts;

    return [0, ...starts].map((start, index) =>
        lines.slice(start, starts[index]).join(""),
    );
}
