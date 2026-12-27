import type { OneTimePasswordAlgorithmType } from "../types/crypto.type.js";

/** The arguments of `getTotpCode`. */
export type GetTotpCodeArgumentsType = {
    /** The shared secret, as Base32 text or as bytes, of 10 bytes or more. */
    secret: string | Uint8Array;
    /**
     * The moment of the code, as a `Date` or in milliseconds.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
    /**
     * How long one code lasts, in seconds: a whole number from 1.
     *
     * @defaultValue 30
     */
    period?: number;
    /**
     * The length of the code: 6, 7 or 8.
     *
     * @defaultValue 6
     */
    digits?: number;
    /**
     * The HMAC hash. Most authenticator apps know `"SHA-1"` only.
     *
     * @defaultValue "SHA-1"
     */
    algorithm?: OneTimePasswordAlgorithmType;
};
