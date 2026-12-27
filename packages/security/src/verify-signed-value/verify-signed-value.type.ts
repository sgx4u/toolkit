import type { CryptoDataType } from "../types/crypto.type.js";

/** The arguments of `verifySignedValue`. */
export type VerifySignedValueArgumentsType = {
    /** The text `signValue` returned. It may come from anyone. */
    signedValue: string;
    /** The secret that signs now, of 32 bytes or more. */
    secret: CryptoDataType;
    /**
     * Earlier secrets that are still accepted while the secret is being
     * changed, each of 32 bytes or more.
     *
     * @defaultValue []
     */
    oldSecrets?: readonly CryptoDataType[];
    /**
     * The `context` the value was signed with.
     *
     * @defaultValue ""
     */
    context?: string;
};
