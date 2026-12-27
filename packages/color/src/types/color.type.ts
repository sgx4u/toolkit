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

/** The red, green and blue channels of a color, without its alpha. */
export type RgbChannelsType = Pick<RgbColorType, "red" | "green" | "blue">;

/**
 * A color a function takes: a CSS color string in a notation
 * `parseColor` reads, or its channels.
 */
export type ColorInputType = string | RgbColorType;
