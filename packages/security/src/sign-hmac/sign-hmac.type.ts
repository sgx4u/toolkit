import type {
    CryptoDataType,
    DigestEncodingType,
    HashAlgorithmType,
} from "../types/crypto.type.js";

/** The arguments of `signHmac`. */
export type SignHmacArgumentsType = {
    /** The text, taken as UTF-8, or the bytes to sign. */
    data: CryptoDataType;
    /**
     * The shared secret, as text taken as UTF-8 or as bytes. At least 1 byte;
     * use 32 random bytes or more for a secret you choose.
     */
    secret: CryptoDataType;
    /**
     * The hash of the HMAC.
     *
     * @defaultValue "SHA-256"
     */
    algorithm?: HashAlgorithmType;
    /**
     * How the signature is written: lowercase hex, Base64 with padding, or
     * URL-safe Base64 without padding.
     *
     * @defaultValue "hex"
     */
    encoding?: DigestEncodingType;
};
