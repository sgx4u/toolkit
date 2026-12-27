import type { CryptoDataType } from "../types/crypto.type.js";

/** The arguments of `signValue`. */
export type SignValueArgumentsType = {
    /**
     * The text to sign, taken as UTF-8. Everyone who sees the result can read
     * it.
     */
    value: string;
    /**
     * The secret, of 32 bytes or more: text taken as UTF-8, or bytes. Keep it
     * on the server.
     */
    secret: CryptoDataType;
    /**
     * What the signature is for, such as `"unsubscribe"` or `"user:42"`. It is
     * not stored in the result and not secret; verification needs the same
     * text, so the result cannot be used for anything else.
     *
     * @defaultValue ""
     */
    context?: string;
};
