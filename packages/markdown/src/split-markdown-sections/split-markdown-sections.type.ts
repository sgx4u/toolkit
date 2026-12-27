/** A document and how deep to cut it. */
export type SplitMarkdownSectionsArgumentsType = {
    /** The document. */
    markdown: string;
    /**
     * The deepest heading level that starts a section, `1` through `6`. A
     * deeper heading stays in the content of the section above it. Below `1` no
     * heading starts a section, and above `6` every heading does.
     *
     * @defaultValue `6`
     */
    maximumLevel?: number;
};

/** A heading and what is under it. */
export type MarkdownSectionType = {
    /** Heading level, `1` through `6`, or `0` for the text before it. */
    level: number;
    /** The heading text with inline markup removed. */
    text: string;
    /** The anchor GitHub gives the heading. */
    anchor: string;
    /** The heading texts from the outermost one down to this one. */
    path: string[];
    /** The section as written, from its heading line. */
    content: string;
};
