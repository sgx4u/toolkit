import { decodeBase64UrlToBytes } from "@sgx4u/string";
import { decryptWithSecret } from "../utils/encryption.util.js";
import type { DecryptTextArgumentsType } from "./decrypt-text.type.js";

/**
 * Gives back the text `encryptText` encrypted.
 *
 * Pass the `key` or the `password` it was encrypted with. It gives `undefined`
 * for a wrong key or password, a password result opened with a key or the other
 * way round, another `context`, a changed or cut result and other text, without
 * saying which, and never part of the text. An empty text gives `""`, so test
 * the result against `undefined`. Spaces and line breaks inside or after the
 * result, and the `=` padding that Base64 calls for, are passed over.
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
 * await decryptText({ encrypted: "v1.uCHZcqp34Hm9528-eIr-ucG1q07SK96s842gVOEKTkgsQA", key: "A".repeat(43) }) // "secret"
 * await decryptText({ encrypted: "v1.AAAA", key: "A".repeat(43) }) // undefined
 * @see {@link encryptText} Encrypts a text.
 */
export async function decryptText({
    encrypted,
    key,
    oldKeys = [],
    password,
    context = "",
}: DecryptTextArgumentsType): Promise<string | undefined> {
    const bytes = await decryptWithSecret({
        functionName: "decryptText",
        encrypted: readLayout(encrypted),
        key,
        oldKeys,
        password,
        context,
    });
    if (bytes === undefined) return undefined;

    try {
        // Bytes that are not text, and a leading U+FEFF, stay what they are.
        return new TextDecoder("utf-8", {
            fatal: true,
            ignoreBOM: true,
        }).decode(bytes);
    } catch {
        return undefined;
    }
}

/**
 * Turns `v1.` or `v2.` text into the bytes of its layout, or into no bytes when
 * it is other text.
 */
function readLayout(text: string): Uint8Array<ArrayBuffer> {
    const match = typeof text === "string" ? /^v([12])\./.exec(text) : null;
    const body = match ? decodeBase64UrlToBytes(text.slice(3)) : undefined;
    if (match === null || body === undefined) return new Uint8Array();

    const layout = new Uint8Array(1 + body.length);
    layout[0] = Number(match[1]);
    layout.set(body, 1);

    return layout;
}
