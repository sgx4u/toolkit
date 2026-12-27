/** A video on YouTube or Vimeo. */
export type ParsedVideoUrlType = {
    /** The site the video is on. */
    provider: "youtube" | "vimeo";
    /** The id of the video on that site. */
    id: string;
    /** Where the video starts, when the address says so. */
    startSeconds?: number;
    /** The address for the `src` of an `<iframe>`. */
    embedUrl: string;
};
