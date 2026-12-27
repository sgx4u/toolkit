/** What sort of hidden or look-blank character was found. */
export type HiddenCharacterKindType =
    "tag" | "invisible" | "bidi" | "variation-selector" | "control" | "blank";

/** One hidden character of a text. */
export type HiddenCharacterType = {
    /** What sort of character it is. */
    kind: HiddenCharacterKindType;

    /** Where it starts in the text, as a string index. */
    index: number;

    /** How many string positions it takes: 1, or 2 above U+FFFF. */
    length: number;

    /** Its Unicode code point. */
    codePoint: number;

    /** Its Unicode name, given for the characters met most often. */
    name?: string;
};
