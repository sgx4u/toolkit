import type { MarkdownLinkType } from "../extract-markdown-links/extract-markdown-links.type.js";

/** A document and what gives each of its links an address. */
export type ReplaceMarkdownLinksArgumentsType = {
    /** The document. */
    markdown: string;
    /**
     * Gets one link or image and returns the address it should have, or
     * `undefined` to keep it.
     */
    replace: (link: MarkdownLinkType) => string | undefined;
};
