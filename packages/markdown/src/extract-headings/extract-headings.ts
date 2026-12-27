import { readHeadings } from "../utils/markdown-headings.util.js";
import type { MarkdownHeadingType } from "./extract-headings.type.js";

/**
 * Returns the headings of a Markdown document, for a table of contents.
 *
 * Each heading is `{ level, text, anchor }`. Both forms of CommonMark are
 * read: `#` marks, and a line of `=` or `-` under the text. A heading inside
 * a quote or a list counts too. Code, HTML blocks and comments, and YAML or
 * TOML front matter at the start are skipped. `text` is what a reader sees:
 * inline markup is removed by the rules of {@link stripMarkdown}, HTML tags
 * outside code are removed too, and `&amp;` becomes `&`. `anchor` is the one
 * GitHub makes: lower case, punctuation and images removed, spaces to `-`, and
 * `-1`, `-2` and so on for a repeated one. Quotes and lists nested more than 50
 * deep are read as text. Empty text returns `[]`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * extractHeadings("# Hello **world**")
 * // [{ level: 1, text: "Hello world", anchor: "hello-world" }]
 * extractHeadings("Title\n=====")
 * // [{ level: 1, text: "Title", anchor: "title" }]
 * extractHeadings("## Q&amp;A <sup>new</sup>")
 * // [{ level: 2, text: "Q&A new", anchor: "qa-new" }]
 * extractHeadings("```\n# not a heading\n```") // []
 * @see {@link stripMarkdown} Returns the plain text of a Markdown document.
 * @see {@link extractCodeBlocks} Returns the fenced code blocks of Markdown.
 * @see {@link extractMarkdownLinks} Returns the links and images of Markdown.
 * @see {@link splitFrontMatter} Separates the same front matter.
 * @see {@link splitMarkdownSections} Cuts the document at these headings.
 */
export function extractHeadings(markdown: string): MarkdownHeadingType[] {
    return readHeadings(markdown).map(({ level, text, anchor }) => ({
        level,
        text,
        anchor,
    }));
}
