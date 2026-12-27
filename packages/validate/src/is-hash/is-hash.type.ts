/**
 * Digest name accepted by `isHash`.
 *
 * The check is the length and the alphabet of a digest of that algorithm.
 * It does not compute a digest.
 */
export type HashAlgorithmType = "md5" | "sha1" | "sha256" | "sha384" | "sha512";
/** How the bytes of a digest are written as text. */
export type HashEncodingType = "hex" | "base64" | "base64url";
export type IsHashArgumentsType = {
    /** The text this function reads. */
    text: string;
    /** Which digest length to expect. */
    algorithm: HashAlgorithmType;
    /**
     * How the digest is written.
     *
     * @defaultValue `"hex"`
     */
    encoding?: HashEncodingType;
};
