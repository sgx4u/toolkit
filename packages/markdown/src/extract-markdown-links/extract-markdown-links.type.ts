/** One Markdown link or image. */
export type MarkdownLinkType = {
    /** `"image"` for `![alt](url)`, otherwise `"link"`. */
    kind: "link" | "image";
    /** The link text or the image alternative text, with escapes decoded. */
    text: string;
    /** The destination, with escapes and entities decoded. */
    url: string;
    /** The title, or `undefined` when the link has none. */
    title: string | undefined;
};
