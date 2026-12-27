/** Arguments of {@link createShareLink}. */
export type CreateShareLinkArgumentsType = {
    /** The service whose share page opens. `x` was Twitter. */
    provider:
        | "x"
        | "facebook"
        | "linkedin"
        | "whatsapp"
        | "telegram"
        | "reddit"
        | "bluesky"
        | "threads";
    /** The page to share, as a full `http` or `https` URL. */
    url: string;
    /**
     * The message, or the title of the post on Reddit. Spaces and line breaks
     * at its ends are cut. Facebook and LinkedIn take none, so it is left out
     * there: they show the title of the Open Graph tags of the page.
     */
    text?: string;
};
