import { hashData } from "@sgx4u/security";
import {
    s3Services,
    signingAlgorithm,
    unsignedPayload,
} from "../constants/aws.constant.js";
import { readExpiresIn, readSigningScope } from "../utils/argument.util.js";
import {
    formatCanonicalHeaders,
    formatQuery,
    readHeaders,
    readMethod,
    readRequestUrl,
} from "../utils/request.util.js";
import { signCanonicalRequest } from "../utils/signature.util.js";
import { encodeUriText } from "../utils/uri.util.js";
import type { PresignAwsUrlArgumentsType } from "./presign-aws-url.type.js";

/**
 * Writes a URL that carries its own Signature Version 4, so that it works
 * without credentials until it expires, such as a download or upload link.
 *
 * The result is the URL that was signed: its path and query are encoded again,
 * the query is sorted and `X-Amz-Signature` comes last. Whoever uses it must
 * use the same method and send each given header with the same value. For
 * `s3`, `s3-outposts` and `s3-object-lambda` the body is not signed; for other
 * services the URL is signed for an empty body. A URL signed with temporary
 * credentials stops working when they expire, also before `expiresIn`.
 *
 * The session token is signed as part of the query. AWS IoT Core's WebSocket
 * endpoint (`iotdevicegateway`) expects it added after signing instead: leave
 * `sessionToken` out and append
 * `&X-Amz-Security-Token=${encodeURIComponent(sessionToken)}` to the result.
 *
 * @throws {RangeError} The promise rejects when an argument could not give a
 * working URL: see the fields of the arguments. No message holds a secret, a
 * token or a URL.
 * @throws {Error} The promise rejects when `crypto.subtle` is missing.
 *
 * @example
 * await presignAwsUrl({
 *     accessKeyId: "AKIAIOSFODNN7EXAMPLE",
 *     secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
 *     region: "us-east-1",
 *     now: Date.UTC(2013, 4, 24),
 *     expiresIn: 86_400,
 *     url: "https://examplebucket.s3.amazonaws.com/test.txt",
 * });
 * // "https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404"
 * @see {@link signAwsRequest} Puts the signature in headers.
 * @see {@link presignS3Post} Limits the size and type of a browser upload.
 * @see {@link formatS3ObjectUrl} Writes the URL of an S3 object.
 * @see {@link presignCloudFrontUrl} Signs a URL of CloudFront.
 */
export async function presignAwsUrl({
    url,
    service = "s3",
    method,
    expiresIn,
    headers,
    ...credentials
}: PresignAwsUrlArgumentsType): Promise<string> {
    const scope = readSigningScope("presignAwsUrl", credentials, service);
    const target = readRequestUrl("presignAwsUrl", url, service, [
        "http",
        "https",
        "ws",
        "wss",
    ]);
    const verb = readMethod("presignAwsUrl", method);
    const lifetime = readExpiresIn("presignAwsUrl", expiresIn);
    const { canonicalHeaders, signedHeaders } = formatCanonicalHeaders([
        ["host", target.host],
        ...readHeaders("presignAwsUrl", headers),
    ]);

    const added: [string, string][] = [
        ["X-Amz-Algorithm", signingAlgorithm],
        ["X-Amz-Credential", `${scope.accessKeyId}/${scope.credentialScope}`],
        ["X-Amz-Date", scope.amzDate],
        ["X-Amz-Expires", String(lifetime)],
        ["X-Amz-SignedHeaders", signedHeaders],
    ];
    if (scope.sessionToken !== undefined) {
        added.push(["X-Amz-Security-Token", scope.sessionToken]);
    }

    const query = formatQuery([
        ...target.parameters,
        ...added.map(([name, value]): [string, string] => [
            name,
            encodeUriText(value),
        ]),
    ]);
    const signature = await signCanonicalRequest(
        scope,
        [
            verb,
            target.canonicalPath,
            query,
            canonicalHeaders,
            signedHeaders,
            s3Services.has(service)
                ? unsignedPayload
                : await hashData({ data: "" }),
        ].join("\n"),
    );

    return `${target.origin}${target.sentPath}?${query}&X-Amz-Signature=${signature}`;
}
