/** What the content of a file says the file is. */
export type DetectedFileType = {
    /** The media type, such as `image/png`. */
    mimeType: string;
    /** The usual extension of that type, without the dot, such as `png`. */
    extension: string;
};
