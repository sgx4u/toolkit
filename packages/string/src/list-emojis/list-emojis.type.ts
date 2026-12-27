/** A group of emoji, as Unicode names it. */
export type EmojiGroupType =
    | "Smileys & Emotion"
    | "People & Body"
    | "Animals & Nature"
    | "Food & Drink"
    | "Travel & Places"
    | "Activities"
    | "Objects"
    | "Symbols"
    | "Flags";

/** The options of `listEmojis`. */
export type ListEmojisOptionsType = {
    /**
     * The one group to list.
     *
     * @defaultValue every group
     */
    group?: EmojiGroupType;
    /**
     * Leaves out emoji of a later Unicode Emoji version, such as `15.1`,
     * which an older device shows as empty boxes.
     *
     * @defaultValue every version
     */
    maximumVersion?: number;
};

/** One emoji of the list. */
export type EmojiType = {
    /** The emoji without a skin tone, with U+FE0F where Unicode puts it. */
    emoji: string;
    /** The English CLDR short name, such as `"waving hand"`. */
    name: string;
    /** The group the emoji is in. */
    group: EmojiGroupType;
    /** The shortcodes without colons, the preferred one first. May be empty. */
    shortcodes: string[];
    /** Whether `setEmojiSkinTone` can give the emoji a skin tone. */
    hasSkinTones: boolean;
    /**
     * The Unicode Emoji version that added the emoji, such as `15.1`. Emoji
     * from before version `1` have `0.6` or `0.7`. The skin tones of an emoji
     * can be of a later version.
     */
    version: number;
};
