import type { RgbColorType } from "../types/color.type.js";

/** The pixels `getDominantColors` reads, and how many colors to give. */
export type GetDominantColorsArgumentsType = {
    /**
     * The pixels as red, green, blue and alpha bytes, four for each pixel,
     * such as `ImageData.data` of a canvas. A length that does not divide by
     * four leaves the call without an answer.
     */
    pixels: ArrayLike<number>;

    /**
     * The most colors to give: a whole number of 0 or more. Any other value
     * leaves the call without an answer.
     *
     * @defaultValue 5
     */
    count?: number;
};

/** One of the main colors of an image. */
export type DominantColorType = {
    /**
     * The average color of the pixels of the group, opaque and not rounded
     * to whole numbers.
     */
    color: Required<RgbColorType>;

    /** The part of the counted pixels in the group, above 0 and at most 1. */
    share: number;
};
