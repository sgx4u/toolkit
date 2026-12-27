export type HtmlToMarkdownArgumentsType = {
    /** The HTML: a whole document or a fragment. */
    html: string;

    /**
     * The absolute address that relative links and images are resolved
     * against.
     *
     * @defaultValue `undefined`, which keeps every address as written
     */
    baseUrl?: string;

    /**
     * Whether images are written.
     *
     * @defaultValue `true`
     */
    includeImages?: boolean;

    /**
     * Elements to leave out with their content, such as `["nav", "footer"]`.
     *
     * @defaultValue `[]`
     */
    ignoreTags?: readonly string[];
};
