import { encodeBase64Url } from "@sgx4u/string";
import { minimumSigningSecretBytes } from "../constants/signature.constant.js";
import { isEqualConstantTime } from "../is-equal-constant-time/is-equal-constant-time.js";
import type { CryptoDataType } from "../types/crypto.type.js";
import { getSecretBytes } from "./argument.util.js";
import { joinBytes, toBytes } from "./bytes.util.js";
import { computeHmac } from "./hmac.util.js";

/** The arguments of `createSignature`. */
type CreateSignatureArgumentsType = {
    functionName: string;
    /** Keeps a signature of one kind from passing as another kind. */
    purpose: "value" | "token";
    text: string;
    secret: CryptoDataType;
    context: string;
};

/**
 * Gives the URL-safe Base64 HMAC-SHA-256 of a signed value or token.
 *
 * An empty context signs `sgx4u.<purpose>.v1:` and the text. Another one signs
 * `sgx4u.<purpose>.v2:`, its length in bytes, a colon, the context and the
 * text, so no text can pass for part of a context.
 *
 * @throws {RangeError} When the context is not text or bytes, or the secret is
 * too short.
 * @throws {Error} When `crypto.subtle` is missing.
 */
export async function createSignature({
    functionName,
    purpose,
    text,
    secret,
    context,
}: CreateSignatureArgumentsType): Promise<string> {
    const signature = await computeHmac({
        functionName,
        data: writeSignedData({ functionName, purpose, text, context }),
        secret: getSecretBytes({
            functionName,
            name: "secret",
            secret,
            minimumBytes: minimumSigningSecretBytes,
        }),
        algorithm: "SHA-256",
    });

    return encodeBase64Url(signature);
}

/** Writes the bytes a signature is made of. */
function writeSignedData({
    functionName,
    purpose,
    text,
    context,
}: Omit<CreateSignatureArgumentsType, "secret">): Uint8Array<ArrayBuffer> {
    const contextBytes = toBytes(context, functionName, "context");
    const prefix =
        contextBytes.length === 0
            ? `sgx4u.${purpose}.v1:`
            : `sgx4u.${purpose}.v2:${contextBytes.length}:`;
    const encoder = new TextEncoder();

    return joinBytes(
        encoder.encode(prefix),
        contextBytes,
        encoder.encode(text),
    );
}

/** The arguments of `isSignedByAny`. */
type IsSignedByAnyArgumentsType = Omit<
    CreateSignatureArgumentsType,
    "secret"
> & {
    signature: string;
    secret: CryptoDataType;
    oldSecrets: readonly CryptoDataType[];
};

/**
 * Tells whether the signature was made with the secret or with an old one.
 *
 * Every secret is checked for its length first, so a short old secret is an
 * error even when the current one matches.
 *
 * @throws {RangeError} When a secret is too short.
 */
export async function isSignedByAny({
    signature,
    secret,
    oldSecrets,
    ...signed
}: IsSignedByAnyArgumentsType): Promise<boolean> {
    for (const oldSecret of oldSecrets) {
        getSecretBytes({
            functionName: signed.functionName,
            name: "oldSecrets",
            secret: oldSecret,
            minimumBytes: minimumSigningSecretBytes,
        });
    }

    for (const candidate of [secret, ...oldSecrets]) {
        const expected = await createSignature({
            ...signed,
            secret: candidate,
        });
        if (isEqualConstantTime({ value: signature, expected })) return true;
    }

    return false;
}
