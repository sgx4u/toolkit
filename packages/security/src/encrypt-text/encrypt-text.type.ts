import type { EncryptionSecretType } from "../types/crypto.type.js";

/** The arguments of `encryptText`. */
export type EncryptTextArgumentsType = EncryptionSecretType & {
    /** The text to encrypt. */
    text: string;
    /**
     * What the text belongs to, such as `"user:42:apiToken"`. It is not stored
     * in the result and not secret; decryption needs the same text, so the
     * result cannot be moved to another record.
     *
     * @defaultValue ""
     */
    context?: string;
};
