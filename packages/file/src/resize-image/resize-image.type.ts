/** Arguments of `resizeImage`. */
export type ResizeImageArgumentsType = {
    /** The picture, such as the `File` of a file input. */
    image: Blob;
    /** The most pixels the result is wide, above 0. Leave it out for no limit. */
    boxWidth?: number;
    /** The most pixels the result is high, above 0. Leave it out for no limit. */
    boxHeight?: number;
    /**
     * The media type to write. JPEG is smallest for photos in every browser,
     * and has no transparency.
     *
     * @defaultValue The type of `image` when it is one of these, else
     * `"image/jpeg"`.
     */
    mimeType?: "image/jpeg" | "image/png" | "image/webp";
    /**
     * How good a JPEG or WebP picture looks, from 0 to 1. More is larger.
     *
     * @defaultValue 0.8
     */
    quality?: number;
    /**
     * The CSS color behind the transparent parts of a picture written as JPEG.
     *
     * @defaultValue "white"
     */
    background?: string;
};

/** The picture `resizeImage` made. */
export type ResizedImageType = {
    /** The new file. Its `type` says what was written. */
    blob: Blob;
    /** The width in pixels. */
    width: number;
    /** The height in pixels. */
    height: number;
};
