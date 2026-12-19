/** An sRGB color as channel numbers. */
export type RgbColorType = {
    /** Red channel, from 0 to 255. It may be a fraction. */
    red: number;

    /** Green channel, from 0 to 255. It may be a fraction. */
    green: number;

    /** Blue channel, from 0 to 255. It may be a fraction. */
    blue: number;

    /**
     * Opacity, from 0 (fully see-through) to 1 (fully opaque).
     *
     * @defaultValue 1
     */
    alpha?: number;
};

/**
 * A color a contrast function takes: a CSS color string in a notation
 * `parseColor` reads, or its channels.
 */
export type ColorInputType = string | RgbColorType;

/** The two colors a contrast function compares. */
export type ColorPairType = {
    /**
     * The color drawn on top, such as the text. One that is partly
     * see-through is first blended over `background`.
     */
    foreground: ColorInputType;

    /**
     * The color behind `foreground`. One that is partly see-through has no
     * answer, because what shows through it is unknown.
     */
    background: ColorInputType;
};
