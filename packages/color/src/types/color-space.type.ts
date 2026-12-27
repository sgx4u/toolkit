import type { RgbColorType } from "./color.type.js";

/** A color as hue, saturation and lightness. */
export type HslColorType = {
    /** Hue in degrees, from 0 to under 360. A gray has 0. */
    hue: number;

    /** Saturation, from 0 to 100. */
    saturation: number;

    /** Lightness, from 0 (black) to 100 (white). */
    lightness: number;

    /** Opacity, from 0 to 1. */
    alpha: number;
};

/** A color as hue, saturation and value, which color pickers show. */
export type HsvColorType = {
    /** Hue in degrees, from 0 to under 360. A gray has 0. */
    hue: number;

    /** Saturation, from 0 to 100. */
    saturation: number;

    /** Value, also called brightness, from 0 (black) to 100. */
    value: number;

    /** Opacity, from 0 to 1. */
    alpha: number;
};

/** A color in OKLab. */
export type OklabColorType = {
    /** Perceived lightness, from 0 (black) to 1 (white). */
    lightness: number;

    /** Green to red axis; 0 is neutral. */
    a: number;

    /** Blue to yellow axis; 0 is neutral. */
    b: number;

    /** Opacity, from 0 to 1. */
    alpha: number;
};

/** A color in OKLCH, the polar form of OKLab. */
export type OklchColorType = {
    /** Perceived lightness, from 0 (black) to 1 (white). */
    lightness: number;

    /** Colorfulness, from 0 for a gray to about 0.32 in sRGB. */
    chroma: number;

    /** Hue in degrees, from 0 to under 360. A gray has 0. */
    hue: number;

    /** Opacity, from 0 to 1. */
    alpha: number;
};

/** The values of a color in each color space. */
export type ColorSpaceValuesType = {
    rgb: Required<RgbColorType>;
    hsl: HslColorType;
    hsv: HsvColorType;
    oklab: OklabColorType;
    oklch: OklchColorType;
};

/** A color space `convertColor` and `setColorChannel` work in. */
export type ColorSpaceType = keyof ColorSpaceValuesType;
