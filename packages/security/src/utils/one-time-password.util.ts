import { decodeBase32ToBytes } from "@sgx4u/string";
import { minimumOneTimePasswordSecretBytes } from "../constants/one-time-password.constant.js";
import type { OneTimePasswordAlgorithmType } from "../types/crypto.type.js";
import { assertWholeNumber, getSecretBytes } from "./argument.util.js";
import { computeHmac } from "./hmac.util.js";

/**
 * Gives the bytes of a one-time password secret, from Base32 text or bytes.
 *
 * @throws {RangeError} When the text is not Base32 or the secret is shorter
 * than 10 bytes.
 */
export function getOneTimePasswordSecretBytes(
    functionName: string,
    secret: string | Uint8Array,
): Uint8Array<ArrayBuffer> {
    const bytes =
        typeof secret === "string" ? decodeBase32ToBytes(secret) : secret;
    if (bytes === undefined) {
        throw new RangeError(`${functionName}: secret must be Base32 text`);
    }

    return getSecretBytes({
        functionName,
        name: "secret",
        secret: bytes,
        minimumBytes: minimumOneTimePasswordSecretBytes,
    });
}

/** The arguments of `computeOneTimeCode`. */
type ComputeOneTimeCodeArgumentsType = {
    functionName: string;
    secret: Uint8Array<ArrayBuffer>;
    counter: number;
    digits: number;
    algorithm: OneTimePasswordAlgorithmType;
};

/**
 * Gives the RFC 4226 code of one counter value.
 *
 * @throws {RangeError} When `digits` is not 6, 7 or 8.
 */
export async function computeOneTimeCode({
    functionName,
    secret,
    counter,
    digits,
    algorithm,
}: ComputeOneTimeCodeArgumentsType): Promise<string> {
    assertWholeNumber({
        functionName,
        name: "digits",
        value: digits,
        minimum: 6,
        maximum: 8,
    });
    const message = new DataView(new ArrayBuffer(8));
    message.setBigUint64(0, BigInt(counter));
    const hash = await computeHmac({
        functionName,
        data: new Uint8Array(message.buffer),
        secret,
        algorithm,
    });
    const offset = hash[hash.length - 1]! & 0x0f;
    const number = new DataView(hash.buffer).getUint32(offset) & 0x7fffffff;

    return String(number % 10 ** digits).padStart(digits, "0");
}
