import { readLinkAddresses } from "./link-label.util.js";
import { stripInlineMarkdown } from "./strip-inline-markdown.util.js";
import type { MarkdownHeadingType } from "../extract-headings/extract-headings.type.js";
import { uniqueGithubAnchor } from "./github-slug.util.js";
import { readMarkdownBlocks } from "./markdown-blocks.util.js";
import type { MarkdownBlocksType } from "./markdown-blocks.util.js";
import { joinTextLines } from "./markdown-source.util.js";

/**
 * The headings of a document, each with the line it starts on.
 *
 * @example
 * readHeadings("text\n\n## A")
 * // [{ level: 2, text: "A", anchor: "a", line: 2 }]
 */
export function readHeadings(
    markdown: string,
): (MarkdownHeadingType & { line: number })[] {
    return describeHeadings(readMarkdownBlocks(markdown));
}

/**
 * The same for a document that is already read, one for each heading block.
 *
 * @example
 * describeHeadings(readMarkdownBlocks("# A"))[0]?.anchor // "a"
 */
export function describeHeadings({
    blocks,
    definitions,
}: Pick<MarkdownBlocksType, "blocks" | "definitions">): (MarkdownHeadingType & {
    line: number;
})[] {
    const references = readLinkAddresses(definitions);
    const occurrences = new Map<string, number>();

    return blocks.flatMap((block) => {
        if (block.kind !== "heading") return [];
        const { level, segments } = block;
        const source = joinTextLines(segments);
        const text = stripInlineMarkdown(source, references, {
            dropHtml: true,
        });
        // GitHub reads no text from an image and keeps every space.
        const anchorText = source.includes("![")
            ? stripInlineMarkdown(source, references, {
                  dropHtml: true,
                  dropImages: true,
              })
            : text;

        return {
            level,
            text: text.replace(/\s+/g, " ").trim(),
            anchor: uniqueGithubAnchor(anchorText, occurrences),
            line: segments[0]!.row,
        };
    });
}
