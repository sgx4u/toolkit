import type { OneTimePasswordAlgorithmType } from "../types/crypto.type.js";

/** The arguments of `getHotpCode`. */
export type GetHotpCodeArgumentsType = {
    /** The shared secret, as Base32 text or as bytes, of 10 bytes or more. */
    secret: string | Uint8Array;
    /** The counter, a whole number from 0. */
    counter: number;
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
