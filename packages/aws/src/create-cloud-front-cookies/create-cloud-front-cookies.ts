import {
    assertPolicyResource,
    encodeCloudFrontBase64,
    formatPolicy,
    readCloudFrontConditions,
    signPolicy,
} from "../utils/cloudfront.util.js";
import type { CreateCloudFrontCookiesArgumentsType } from "./create-cloud-front-cookies.type.js";

/**
 * Gives the names and values of CloudFront signed cookies, which open every
 * file that matches a URL pattern until they expire.
 *
 * Use them where one signed URL per file is impractical, such as for the
 * segments of an HLS video. There are four cookies: `CloudFront-Signature`,
 * `CloudFront-Key-Pair-Id`, `CloudFront-Hash-Algorithm` (`SHA256`), and
 * either `CloudFront-Expires`, for the canned policy of one URL, or
 * `CloudFront-Policy`, when `resource` has a `*` or `?` or `startsAt` or
 * `ipRange` is given. Set them yourself, with a `Domain` and `Path` that make
 * the browser send them to the distribution, and with `Secure` and
 * `HttpOnly`. The values need no encoding.
 *
 * @throws {RangeError} The promise rejects when an argument could not give
 * working cookies: see the fields of the arguments. No message holds a key or
 * a URL.
 * @throws {Error} The promise rejects when `crypto.subtle` is missing.
 *
 * @example
 * const privateKey = process.env.CLOUDFRONT_PRIVATE_KEY!;
 * await createCloudFrontCookies({
 *     resource: "https://d111111abcdef8.cloudfront.net/videos/*",
 *     keyPairId: "K2JCJMDEHXQW5F",
 *     privateKey,
 *     expiresAt: Date.UTC(2026, 0, 1, 10),
 * });
 * // {
 * //     "CloudFront-Policy": "eyJTdGF0ZW1lbnQiOlt7…",
 * //     "CloudFront-Signature": "…",
 * //     "CloudFront-Key-Pair-Id": "K2JCJMDEHXQW5F",
 * //     "CloudFront-Hash-Algorithm": "SHA256",
 * // }
 * @see {@link presignCloudFrontUrl} Signs the URL of one file.
 */
export async function createCloudFrontCookies({
    resource,
    privateKey,
    ...signing
}: CreateCloudFrontCookiesArgumentsType): Promise<Record<string, string>> {
    assertPolicyResource(
        "createCloudFrontCookies",
        resource,
        /^https?:\/\//,
        'a URL or pattern that starts with "http://" or "https://"',
    );
    const conditions = readCloudFrontConditions(
        "createCloudFrontCookies",
        signing,
    );
    const policy = formatPolicy(resource, conditions);
    const isCanned =
        !/[*?]/.test(resource) &&
        conditions.starts === undefined &&
        conditions.ipRange === undefined;
    const signature = await signPolicy(
        "createCloudFrontCookies",
        privateKey,
        policy,
    );
    const limit: Record<string, string> = isCanned
        ? { "CloudFront-Expires": String(conditions.expires) }
        : { "CloudFront-Policy": encodeCloudFrontBase64(policy) };

    return {
        ...limit,
        "CloudFront-Signature": signature,
        "CloudFront-Key-Pair-Id": signing.keyPairId,
        "CloudFront-Hash-Algorithm": "SHA256",
    };
}
