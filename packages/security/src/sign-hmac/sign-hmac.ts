import { getSecretBytes } from "../utils/argument.util.js";
import { toBytes } from "../utils/bytes.util.js";
import { encodeDigest } from "../utils/digest-text.util.js";
import { computeHmac } from "../utils/hmac.util.js";
import type { SignHmacArgumentsType } from "./sign-hmac.type.js";

/**
 * Signs data with a shared secret (HMAC, RFC 2104) and writes the signature as
 * text.
 *
 * Use it to sign a request for a service that expects an HMAC. The secret is
 * used as it is given: text is not decoded from hex or Base64.
 *
 * @throws {RangeError} When the secret is empty, or `data` or the secret is
 * not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await signHmac({ data: "what do ya want for nothing?", secret: "Jefe" }) // "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
 * @see {@link verifyHmac} Checks a signature.
 * @see {@link signValue} Keeps a value and its signature together.
 */
export async function signHmac({
    data,
    secret,
    algorithm = "SHA-256",
    encoding = "hex",
}: SignHmacArgumentsType): Promise<string> {
    const signature = await computeHmac({
        functionName: "signHmac",
        data: toBytes(data, "signHmac", "data"),
        secret: getSecretBytes({
            functionName: "signHmac",
            name: "secret",
            secret,
            minimumBytes: 1,
        }),
        algorithm,
    });

    return encodeDigest(signature, encoding);
}
