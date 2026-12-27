import type { SignHmacArgumentsType } from "../sign-hmac/sign-hmac.type.js";

/** The arguments of `verifyHmac`. */
export type VerifyHmacArgumentsType = SignHmacArgumentsType & {
    /**
     * The signature to check, written as `encoding` says. It may come from
     * anyone.
     */
    signature: string;
};
