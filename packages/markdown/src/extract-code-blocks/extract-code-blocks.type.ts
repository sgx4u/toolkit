/**
 * One fenced code block.
 *
 * `language` is the first word of the info string, or `""` when there is
 * none. `info` is the rest of the info string, trimmed.
 */
export type CodeBlockType = {
    /** The language tag, or `""`. */
    language: string;
    /** The rest of the info string after the language, or `""`. */
    info: string;
    /**
     * The code between the fences, with the opening indent removed and
     * without its last line break.
     */
    code: string;
};

export type ExtractCodeBlocksArgumentsType = {
    /** Markdown text or a model reply. */
    markdown: string;
    /**
     * Keep only blocks whose language equals this tag, ignoring case.
     * An empty filter keeps every block.
     *
     * @defaultValue no filter
     */
    language?: string;
};
