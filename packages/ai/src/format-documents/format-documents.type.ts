/** One source a model may cite. */
export type PromptDocumentType = {
    /** The text of the source. */
    content: string;
    /** Its title. */
    title?: string;
    /** Where it comes from, such as a URL or a file path. */
    source?: string;
    /**
     * More values written on the tag, such as `{ year: 2026 }`. Each key is a
     * tag attribute name.
     */
    metadata?: Record<string, string | number | boolean>;
};
