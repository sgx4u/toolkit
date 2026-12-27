/** What a `data:` URL holds. */
export type DataUrlType = {
    /** The type in lower case, such as `image/png`. */
    mediaType: string;
    /** The parameters of the type, with names in lower case. */
    parameters: Record<string, string>;
    /** The data. */
    bytes: Uint8Array<ArrayBuffer>;
    /** Whether the URL wrote the data as Base64. */
    isBase64: boolean;
};
