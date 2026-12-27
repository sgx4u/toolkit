import { hashData } from "@sgx4u/security";
import {
    s3Services,
    signingAlgorithm,
    unsignedPayload,
} from "../constants/aws.constant.js";
import {
    createArgumentError,
    describeValue,
    readSigningScope,
} from "../utils/argument.util.js";
import {
    formatCanonicalHeaders,
    formatQuery,
    readHeaders,
    readMethod,
    readRequestUrl,
} from "../utils/request.util.js";
import { signCanonicalRequest } from "../utils/signature.util.js";
import type {
    SignAwsRequestArgumentsType,
    SignAwsRequestResultType,
} from "./sign-aws-request.type.js";

/** Headers that `fetch` or a proxy adds, drops or rewrites on the way. */
const unsignedHeaderNames = new Set([
    "accept-encoding",
    "connection",
    "content-length",
    "expect",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
    "user-agent",
    "x-amzn-trace-id",
]);

/**
 * Signs a request to AWS or an S3-compatible service with Signature Version 4
 * and gives the method, URL and headers to send.
 *
 * Send the returned `url`, not your own: it is the one that was signed, with
 * its path and query encoded again, so `?lifecycle` becomes `?lifecycle=`. For
 * `s3`, `s3-outposts` and `s3-object-lambda` the path is signed as it is sent
 * and `//` stays; for other services the signature is over the path with `//`
 * collapsed. `URL` removes `.` and `..` segments, as `fetch` does, and an S3
 * path that still holds one after decoding is refused.
 * `x-amz-content-sha256` is added for those three services, for `aoss`, and
 * whenever `bodyHash` is given. A signature is good for a few minutes, so sign
 * again for each retry. Nothing is sent, and the headers you pass are not
 * changed.
 *
 * @throws {RangeError} The promise rejects when an argument could not give a
 * valid request: see the fields of the arguments. No message holds a secret,
 * a token or a URL.
 * @throws {Error} The promise rejects when `crypto.subtle` is missing.
 *
 * @example
 * await signAwsRequest({
 *     accessKeyId: "AKIAIOSFODNN7EXAMPLE",
 *     secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
 *     region: "us-east-1",
 *     now: Date.UTC(2013, 4, 24),
 *     service: "s3",
 *     url: "https://examplebucket.s3.amazonaws.com/test.txt",
 *     headers: { Range: "bytes=0-9" },
 * });
 * // {
 * //     method: "GET",
 * //     url: "https://examplebucket.s3.amazonaws.com/test.txt",
 * //     headers: {
 * //         range: "bytes=0-9",
 * //         "x-amz-date": "20130524T000000Z",
 * //         "x-amz-content-sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
 * //         authorization: "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
 * //     },
 * // }
 * @see {@link presignAwsUrl} Puts the signature in a URL.
 * @see {@link formatS3ObjectUrl} Writes the URL of an S3 object.
 * @see {@link createAwsEventStreamParser} Reads a streamed reply.
 */
export async function signAwsRequest({
    service,
    url,
    method,
    headers,
    body,
    bodyHash,
    ...credentials
}: SignAwsRequestArgumentsType): Promise<SignAwsRequestResultType> {
    const scope = readSigningScope("signAwsRequest", credentials, service);
    const target = readRequestUrl("signAwsRequest", url, service, [
        "http",
        "https",
    ]);
    const verb = readMethod("signAwsRequest", method);
    const given = readHeaders("signAwsRequest", headers);
    if (bodyHash !== undefined) assertBodyHash(bodyHash, body !== undefined);
    const payloadHash = bodyHash ?? (await hashData({ data: body ?? "" }));

    const added: [string, string][] = [["x-amz-date", scope.amzDate]];
    if (
        bodyHash !== undefined ||
        service === "aoss" ||
        s3Services.has(service)
    ) {
        added.push(["x-amz-content-sha256", payloadHash]);
    }

    if (scope.sessionToken !== undefined) {
        added.push(["x-amz-security-token", scope.sessionToken]);
    }

    const { canonicalHeaders, signedHeaders } = formatCanonicalHeaders([
        ["host", target.host],
        ...given.filter(([name]) => !unsignedHeaderNames.has(name)),
        ...added,
    ]);
    const query = formatQuery(target.parameters);
    const signature = await signCanonicalRequest(
        scope,
        [
            verb,
            target.canonicalPath,
            query,
            canonicalHeaders,
            signedHeaders,
            payloadHash,
        ].join("\n"),
    );

    return {
        method: verb,
        url: `${target.origin}${target.sentPath}${query === "" ? "" : `?${query}`}`,
        headers: Object.fromEntries([
            ...given,
            ...added,
            [
                "authorization",
                `${signingAlgorithm} Credential=${scope.accessKeyId}/${scope.credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
            ],
        ]),
    };
}

/** Rejects a hash that is not one, or that comes with a body. */
function assertBodyHash(bodyHash: string, hasBody: boolean): void {
    if (hasBody) {
        throw createArgumentError(
            "signAwsRequest",
            "bodyHash",
            "left out when body is given",
            "both",
        );
    }

    if (bodyHash !== unsignedPayload && !/^[0-9a-f]{64}$/.test(bodyHash)) {
        throw createArgumentError(
            "signAwsRequest",
            "bodyHash",
            `64 lowercase hexadecimal digits or "${unsignedPayload}"`,
            describeValue(bodyHash),
        );
    }
}
