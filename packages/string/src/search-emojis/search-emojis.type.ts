/** The options of `searchEmojis`. */
export type SearchEmojisOptionsType = {
    /** What the user typed, such as `"smi"`, `":+1"` or `"red heart"`. */
    query: string;
    /**
     * The most matches to return. Zero or less gives none.
     *
     * @defaultValue every match
     */
    limit?: number;
    /**
     * Leaves out emoji of a later Unicode Emoji version, such as `15.1`,
     * which an older device shows as empty boxes.
     *
     * @defaultValue every version
     */
    maximumVersion?: number;
};

/** One emoji that matches a search. */
export type EmojiMatchType = {
    /** The emoji without a skin tone. */
    emoji: string;
    /** The English CLDR short name. */
    name: string;
    /** The shortcodes without colons, the preferred one first. May be empty. */
    shortcodes: string[];
    /** The Unicode Emoji version that added the emoji, such as `15.1`. */
    version: number;
};
