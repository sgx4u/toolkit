import type { OneTimePasswordAlgorithmType } from "../types/crypto.type.js";

/** The arguments of `formatOneTimePasswordUri`. */
export type FormatOneTimePasswordUriArgumentsType = {
    /** The shared secret, as Base32 text or as bytes, of 10 bytes or more. */
    secret: string | Uint8Array;
    /** Whose code it is, such as an email address. Not empty, without `:`. */
    accountName: string;
    /** The name of the app or service the account is on, without `:`. */
    issuer?: string;
    /**
     * The counter of a counter-based (HOTP) code, a whole number from 0. Leave
     * it out for a time-based (TOTP) code.
     */
    counter?: number;
    /**
     * How long one time-based code lasts, in seconds.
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
     * The HMAC hash. Many authenticator apps ignore any value but `"SHA-1"`.
     *
     * @defaultValue "SHA-1"
     */
    algorithm?: OneTimePasswordAlgorithmType;
};
