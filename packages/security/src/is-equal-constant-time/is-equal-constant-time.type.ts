import type { CryptoDataType } from "../types/crypto.type.js";

/** The arguments of `isEqualConstantTime`. */
export type IsEqualConstantTimeArgumentsType = {
    /**
     * The text or bytes to check, such as what a request sent. One that is
     * missing, such as a header that is `null`, gives `false`.
     */
    value: CryptoDataType | null | undefined;
    /** The secret text or bytes it must equal. Not empty. */
    expected: CryptoDataType;
};
