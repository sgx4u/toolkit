import { createArgumentError, readUrl } from "../utils/argument.util.js";
import {
    assertPolicyResource,
    encodeCloudFrontBase64,
    formatPolicy,
    readCloudFrontConditions,
    signPolicy,
} from "../utils/cloudfront.util.js";
import type { PresignCloudFrontUrlArgumentsType } from "./presign-cloud-front-url.type.js";

/** The query names CloudFront reads a signature from. */
const reservedNames = [
    "Expires",
    "Policy",
    "Signature",
    "Key-Pair-Id",
    "Hash-Algorithm",
];

/**
 * Writes a CloudFront signed URL, which gives access to a private file until
 * it expires.
 *
 * It signs with a key pair of a CloudFront key group and SHA-256. With only
 * `expiresAt` the URL carries the short canned policy, as `Expires`; with
 * `startsAt`, `ipRange` or `resource` it carries a custom policy, as
 * `Policy`. The parameters follow the query of `url`.
 *
 * The result is the URL as a URL parser writes it, so spaces and non-ASCII
 * characters are percent-encoded. A `*` is also written `%2A`, and a `?`
 * inside the query `%3F`, because CloudFront reads them as wildcards. Use the
 * result as it is.
 *
 * @throws {RangeError} The promise rejects when an argument could not give a
 * working URL: see the fields of the arguments. No message holds a key or a
 * URL.
 * @throws {Error} The promise rejects when `crypto.subtle` is missing.
 *
 * @example
 * const privateKey = process.env.CLOUDFRONT_PRIVATE_KEY!;
 * await presignCloudFrontUrl({
 *     url: "https://d111111abcdef8.cloudfront.net/videos/intro.mp4",
 *     keyPairId: "K2JCJMDEHXQW5F",
 *     privateKey,
 *     expiresAt: Date.UTC(2026, 0, 1, 10),
 * });
 * // "https://d111111abcdef8.cloudfront.net/videos/intro.mp4?Expires=1767261600&Signature=…&Key-Pair-Id=K2JCJMDEHXQW5F&Hash-Algorithm=SHA256"
 * @see {@link createCloudFrontCookies} Gives access to many files at once.
 * @see {@link presignAwsUrl} Presigns a URL of Amazon S3 itself.
 */
export async function presignCloudFrontUrl({
    url,
    resource,
    privateKey,
    ...signing
}: PresignCloudFrontUrlArgumentsType): Promise<string> {
    const target = readTarget(url);
    const conditions = readCloudFrontConditions(
        "presignCloudFrontUrl",
        signing,
    );
    if (resource !== undefined) {
        assertPolicyResource(
            "presignCloudFrontUrl",
            resource,
            /^(?:(?:https?|\*):\/\/|\*)/,
            'a URL pattern that starts with "http://", "https://", "*://" or "*"',
        );
    }

    const policy = formatPolicy(resource ?? target, conditions);
    const isCanned =
        resource === undefined &&
        conditions.starts === undefined &&
        conditions.ipRange === undefined;
    const signature = await signPolicy(
        "presignCloudFrontUrl",
        privateKey,
        policy,
    );
    const limit = isCanned
        ? `Expires=${conditions.expires}`
        : `Policy=${encodeCloudFrontBase64(policy)}`;

    return `${target}${target.includes("?") ? "&" : "?"}${limit}&Signature=${signature}&Key-Pair-Id=${signing.keyPairId}&Hash-Algorithm=SHA256`;
}

/** Gives the URL that is signed, with no character a policy reads as a wildcard. */
function readTarget(text: string): string {
    const url = readUrl("presignCloudFrontUrl", "url", text, ["http", "https"]);
    if (reservedNames.some((name) => url.searchParams.has(name))) {
        throw createArgumentError(
            "presignCloudFrontUrl",
            "url",
            "without the query parameters of a signature",
            "one with such a parameter",
        );
    }

    const path = url.pathname.replace(/\*/g, "%2A");
    const query = url.search
        .slice(1)
        .replace(/\*/g, "%2A")
        .replace(/\?/g, "%3F");

    return `${url.protocol}//${url.host}${path}${query && `?${query}`}`;
}
