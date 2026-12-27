import type { CryptoDataType } from "../types/crypto.type.js";

/** The arguments of `verifySignedToken`. */
export type VerifySignedTokenArgumentsType = {
    /** The token `createSignedToken` returned. It may come from anyone. */
    token: string;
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
     * The `context` the token was signed with.
     *
     * @defaultValue ""
     */
    context?: string;
    /**
     * The moment to check the expiry at, as a `Date` or in milliseconds.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};

/** The result of `verifySignedToken`. */
export type VerifySignedTokenResultType =
    | {
          /** The token is genuine and has not expired. */
          isValid: true;
          /** The data, as JSON reads it back. Check its shape before use. */
          payload: unknown;
      }
    | {
          /** The token must not be trusted. */
          isValid: false;
          /**
           * `"malformed"` for text that is not a token, `"badSignature"` when
           * no secret matches, `"expired"` for a genuine token past its time.
           */
          reason: "malformed" | "badSignature" | "expired";
      };
