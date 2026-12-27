import { isBytes, toBytes } from "../utils/bytes.util.js";
import { decryptWithSecret } from "../utils/encryption.util.js";
import type { DecryptBytesArgumentsType } from "./decrypt-bytes.type.js";

/**
 * Gives back the bytes `encryptBytes` encrypted.
 *
 * Pass the `key` or the `password` they were encrypted with. It gives
 * `undefined` for a wrong key or password, a password result opened with a key
 * or the other way round, another `context`, changed or cut bytes and other
 * data, and never part of the bytes.
 *
 * A password result says how many PBKDF2 iterations it takes, and checking it
 * costs that much. One that asks for more than 10000000 gives `undefined`
 * without any work, and so does a password of more than 4096 characters. Limit
 * how often a stranger can have you try.
 *
 * @throws {RangeError} When not exactly one of `key` and `password` is given, a
 * key is not 32 bytes of Base64, or `context` is not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing, or the runtime refuses the
 * iteration count of the result.
 *
 * @example
 * await decryptBytes({ encrypted: new Uint8Array(40), key: generateEncryptionKey() }) // undefined
 * @see {@link encryptBytes} Encrypts bytes.
 */
export async function decryptBytes({
    encrypted,
    key,
    oldKeys = [],
    password,
    context = "",
}: DecryptBytesArgumentsType): Promise<Uint8Array<ArrayBuffer> | undefined> {
    return decryptWithSecret({
        functionName: "decryptBytes",
        encrypted: isBytes(encrypted)
            ? toBytes(encrypted, "decryptBytes", "encrypted")
            : new Uint8Array(),
        key,
        oldKeys,
        password,
        context,
    });
}
