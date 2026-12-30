/** The themes of the package: five light ones, then five dark ones. */
export type CodeThemeNameType =
    | "light"
    | "paper"
    | "rose"
    | "frost"
    | "sage"
    | "dark"
    | "midnight"
    | "forest"
    | "sunset"
    | "contrast";

/** Arguments of `loadCodeTheme`. */
export type LoadCodeThemeArgumentsType = {
    /**
     * The colours to load.
     *
     * Light:
     * - `"light"`: crimson, violet and blue on white
     * - `"paper"`: ink on warm paper
     * - `"rose"`: pinks and violet on soft rose
     * - `"frost"`: navy, green and plum on icy blue
     * - `"sage"`: deep greens, plum and amber on soft green
     *
     * Dark:
     * - `"dark"`: violet, blue and green on charcoal
     * - `"midnight"`: violet, cyan and gold on deep blue
     * - `"forest"`: greens and gold on dark moss
     * - `"sunset"`: warm tones on dark plum
     * - `"contrast"`: bright colours on black, for the strongest contrast
     */
    theme: CodeThemeNameType;
    /**
     * The font to show the code in, such as `"JetBrains Mono"`, or a CSS list
     * of fonts, such as `"var(--font-code), Menlo"`. Your page loads it. It
     * is written into the CSS as it is, so do not pass text from a reader.
     *
     * Without it the font is Fira Code, which the CSS loads from Google Fonts.
     */
    font?: string;
};
