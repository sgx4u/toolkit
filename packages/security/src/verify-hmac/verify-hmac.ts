import { isEqualConstantTime } from "../is-equal-constant-time/is-equal-constant-time.js";
import { getSecretBytes } from "../utils/argument.util.js";
import { toBytes } from "../utils/bytes.util.js";
import { decodeDigest } from "../utils/digest-text.util.js";
import { computeHmac } from "../utils/hmac.util.js";
import type { VerifyHmacArgumentsType } from "./verify-hmac.type.js";

/**
 * Tells whether a signature is the HMAC of the data under the secret.
 *
 * The bytes are compared in constant time. A signature that is not text of
 * the encoding, or that is cut short, gives `false`. Hex digits may be upper
 * or lower case.
 *
 * @throws {RangeError} When the secret is empty, or `data` or the secret is
 * not text or bytes.
 * @throws {Error} When `crypto.subtle` is missing.
 *
 * @example
 * await verifyHmac({ data: "what do ya want for nothing?", secret: "Jefe", signature: "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843" }) // true
 * await verifyHmac({ data: "hello", secret: "Jefe", signature: "zz" }) // false
 * @see {@link signHmac} Makes a signature.
 * @see {@link verifyWebhookSignature} Checks the signature of a webhook.
 */
export async function verifyHmac({
    data,
    secret,
    signature,
    algorithm = "SHA-256",
    encoding = "hex",
}: VerifyHmacArgumentsType): Promise<boolean> {
    const expected = await computeHmac({
        functionName: "verifyHmac",
        data: toBytes(data, "verifyHmac", "data"),
        secret: getSecretBytes({
            functionName: "verifyHmac",
            name: "secret",
            secret,
            minimumBytes: 1,
        }),
        algorithm,
    });
    // A request without the header has no signature.
    const value =
        typeof signature === "string"
            ? decodeDigest(signature, encoding)
            : undefined;

    return value !== undefined && isEqualConstantTime({ value, expected });
}
