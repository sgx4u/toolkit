/** A kind of address `splitByLinks` can find. */
export type SplitByLinksKindType = "url" | "email" | "mention" | "hashtag";

/** One run of the original text: plain text or one address. */
export type SplitByLinksPartType = {
    /** What the run is. */
    kind: "text" | SplitByLinksKindType;
    /** The text of the run, taken from the input. */
    text: string;
    /**
     * Where a `url` or `email` part leads: the URL itself, with `https://`
     * before a `www.` address, or a `mailto:` link. Other kinds have none.
     */
    href?: string;
};

export type SplitByLinksArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * The kinds of address to find. The rest stays plain text.
     *
     * @defaultValue `["url", "email"]`
     */
    kinds?: readonly SplitByLinksKindType[];
};
