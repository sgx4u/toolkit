import { hashData, signHmac } from "@sgx4u/security";
import { decodeHexToBytes } from "@sgx4u/string";
import { signingAlgorithm } from "../constants/aws.constant.js";
import type { SigningScope } from "./argument.util.js";

/**
 * Gives the signature of a canonical request: the string to sign holds its
 * hash, the moment and the credential scope.
 */
export async function signCanonicalRequest(
    scope: SigningScope,
    canonicalRequest: string,
): Promise<string> {
    const stringToSign = [
        signingAlgorithm,
        scope.amzDate,
        scope.credentialScope,
        await hashData({ data: canonicalRequest }),
    ].join("\n");

    return signWithScope(scope, stringToSign);
}

/**
 * Signs a text with the signing key of the scope: the secret, hashed with the
 * date, the region, the service and `aws4_request` in turn.
 */
export async function signWithScope(
    {
        secretAccessKey,
        amzDate,
        region,
        service,
    }: Pick<SigningScope, "secretAccessKey" | "amzDate" | "region" | "service">,
    text: string,
): Promise<string> {
    let key: string | Uint8Array = `AWS4${secretAccessKey}`;
    for (const data of [amzDate.slice(0, 8), region, service, "aws4_request"]) {
        // `signHmac` writes hexadecimal, so decoding its result cannot fail.
        key = decodeHexToBytes(await signHmac({ data, secret: key }))!;
    }

    return signHmac({ data: text, secret: key });
}
