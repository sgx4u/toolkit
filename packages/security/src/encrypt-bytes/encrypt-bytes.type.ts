import type { EncryptionSecretType } from "../types/crypto.type.js";

/** The arguments of `encryptBytes`. */
export type EncryptBytesArgumentsType = EncryptionSecretType & {
    /** The bytes to encrypt, such as a file. */
    bytes: Uint8Array | ArrayBuffer;
    /**
     * What the bytes belong to, such as a file id. It is not stored in the
     * result and not secret; decryption needs the same text.
     *
     * @defaultValue ""
     */
    context?: string;
};
