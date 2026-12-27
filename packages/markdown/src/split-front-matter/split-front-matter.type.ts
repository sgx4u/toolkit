/** The markup of a front-matter block. */
export type FrontMatterFormatType = "yaml" | "toml";

/** Front matter split from the rest of a Markdown file. */
export type SplitFrontMatterResultType = {
    /**
     * The inner text of the front matter, without the delimiter lines, or
     * `undefined` when the file has none.
     */
    frontMatter: string | undefined;
    /** The document after the front matter, or the whole text when there is none. */
    body: string;
    /** `"yaml"` for `---`, `"toml"` for `+++`, or `undefined` when there is none. */
    format: FrontMatterFormatType | undefined;
};
