import type {
    CryptoDataType,
    DigestEncodingType,
    HashAlgorithmType,
} from "../types/crypto.type.js";

/** The arguments of `hashData`. */
export type HashDataArgumentsType = {
    /** The text, taken as UTF-8, or the bytes to hash. */
    data: CryptoDataType;
    /**
     * The hash to use.
     *
     * @defaultValue "SHA-256"
     */
    algorithm?: HashAlgorithmType;
    /**
     * How the digest is written: lowercase hex, Base64 with padding, or
     * URL-safe Base64 without padding.
     *
     * @defaultValue "hex"
     */
    encoding?: DigestEncodingType;
};
