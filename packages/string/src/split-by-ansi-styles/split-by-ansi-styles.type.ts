/** One of the 16 named terminal colors, for a theme to map. */
export type AnsiColorNameType =
    | "black"
    | "red"
    | "green"
    | "yellow"
    | "blue"
    | "magenta"
    | "cyan"
    | "white"
    | "brightBlack"
    | "brightRed"
    | "brightGreen"
    | "brightYellow"
    | "brightBlue"
    | "brightMagenta"
    | "brightCyan"
    | "brightWhite";

/** A named color, or a lowercase `#rrggbb` color. */
export type AnsiColorType = AnsiColorNameType | `#${string}`;

/** One run of text with the terminal style in force over it. */
export type AnsiStylePartType = {
    /** The text of the run, without escape sequences. It is not empty. */
    text: string;
    /** The text color. Absent for the default color. */
    foreground?: AnsiColorType;
    /** The color behind the text. Absent for the default color. */
    background?: AnsiColorType;
    /** Whether the text is bold. */
    isBold: boolean;
    /** Whether the text is faint. */
    isDim: boolean;
    /** Whether the text is in italics. */
    isItalic: boolean;
    /** Whether the text is underlined, with any kind of underline. */
    isUnderlined: boolean;
    /** Whether the text and background colors are to be swapped. */
    isInverse: boolean;
    /** Whether the text is struck through. */
    isStruckThrough: boolean;
    /**
     * The address of the link over the run, as written. It comes from the
     * output, so check it with a URL sanitizer before you make it a link.
     */
    url?: string;
};
