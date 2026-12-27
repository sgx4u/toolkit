/** A skin tone, or `"none"` for the emoji without one. */
export type EmojiSkinToneType =
    "none" | "light" | "medium-light" | "medium" | "medium-dark" | "dark";

/** The options of `setEmojiSkinTone`. */
export type SetEmojiSkinToneOptionsType = {
    /** One emoji, with or without a skin tone. */
    emoji: string;
    /** The tone to give it, or `"none"` to take the tone off. */
    tone: EmojiSkinToneType;
};
