/** One ATX or setext heading of a Markdown document. */
export type MarkdownHeadingType = {
    /** Heading level, `1` through `6`. */
    level: number;
    /** The heading text with inline markup removed. */
    text: string;
    /**
     * The anchor GitHub gives the heading, unique in this document. It is
     * made from the heading as written, so an image adds nothing to it and
     * two spaces are two hyphens.
     */
    anchor: string;
};
