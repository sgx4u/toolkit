/** The size of a picture, as it is shown on screen. */
export type ImageDimensionsType = {
    /** The width as shown: pixels, or CSS pixels for SVG. */
    width: number;
    /** The height as shown: pixels, or CSS pixels for SVG. */
    height: number;
    /**
     * The EXIF orientation, 1 to 8, that turns the stored pixels into the shown
     * picture. 1 means they are stored upright. From 5 to 8 the picture is
     * stored on its side, and `width` and `height` are already swapped.
     */
    orientation: number;
};
