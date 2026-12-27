export type MarkdownToHtmlArgumentsType = {
    /** The Markdown document, such as a comment or a model reply. */
    markdown: string;

    /**
     * Whether HTML written in the document is passed through as it is. With
     * `false` it is shown as text, apart from a `<br>` without attributes,
     * which breaks the line, and `<!---->`, which is left out. Set it only for
     * a document you trust, or clean the result with `sanitizeHtml` of
     * `@sgx4u/html` before it reaches a page. Addresses that can run code are
     * removed from Markdown links and images either way, but not from the HTML
     * passed through.
     *
     * @defaultValue `false`
     */
    allowHtml?: boolean;

    /**
     * Whether each heading gets an `id`, the anchor that `extractHeadings`
     * gives it, so that a table of contents can link to it. A heading whose
     * anchor is empty gets none. For a document from a stranger, note that an
     * `id` can shadow a property of the page.
     *
     * @defaultValue `false`
     */
    includeHeadingIds?: boolean;

    /**
     * Whether every line break inside a paragraph is written as `<br />`, as a
     * chat shows it. With `false` only a break after two spaces or a `\` is,
     * as in CommonMark.
     *
     * @defaultValue `false`
     */
    keepLineBreaks?: boolean;
};
