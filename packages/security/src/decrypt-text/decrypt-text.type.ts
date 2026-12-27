import type { DecryptionSecretType } from "../types/crypto.type.js";

/** The arguments of `decryptText`. */
export type DecryptTextArgumentsType = DecryptionSecretType & {
    /** The string `encryptText` returned. It may come from anyone. */
    encrypted: string;
    /**
     * The `context` the text was encrypted with.
     *
     * @defaultValue ""
     */
    context?: string;
};
