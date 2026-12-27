import type { DecryptionSecretType } from "../types/crypto.type.js";

/** The arguments of `decryptBytes`. */
export type DecryptBytesArgumentsType = DecryptionSecretType & {
    /** The bytes `encryptBytes` returned. They may come from anyone. */
    encrypted: Uint8Array | ArrayBuffer;
    /**
     * The `context` the bytes were encrypted with.
     *
     * @defaultValue ""
     */
    context?: string;
};
