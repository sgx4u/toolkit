/** One item of a task list, such as `- [x] Ship`. */
export type MarkdownTaskType = {
    /**
     * The first paragraph of the item without the box and inline markup, as
     * `stripMarkdown` writes it. A paragraph of several lines keeps them.
     */
    text: string;
    /** Whether the box holds `x` or `X`. */
    isDone: boolean;
    /** How many list items the item is in: `0` for an item of an outer list. */
    depth: number;
    /**
     * Where the character between the brackets is in the document, as a
     * string index (UTF-16 code units).
     */
    markIndex: number;
};
