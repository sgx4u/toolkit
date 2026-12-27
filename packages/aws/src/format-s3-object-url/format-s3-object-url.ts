import {
    assertObjectKey,
    createArgumentError,
    describeValue,
    readUrl,
} from "../utils/argument.util.js";
import { encodeUriText } from "../utils/uri.util.js";
import type { FormatS3ObjectUrlArgumentsType } from "./format-s3-object-url.type.js";

/**
 * Writes the URL of an object, or of a bucket, in Amazon S3 or an
 * S3-compatible service, with its key correctly encoded.
 *
 * A key may hold `#`, `?`, `+`, `%` and spaces, which break a URL built by
 * hand. Every byte of the key is encoded except `A-Z a-z 0-9 - . _ ~` and the
 * `/` between its segments. The URL is not signed.
 *
 * @throws {RangeError} When an argument could not name the object: see the
 * fields of the arguments.
 *
 * @example
 * formatS3ObjectUrl({
 *     endpoint: "https://s3.eu-west-1.amazonaws.com",
 *     bucket: "my-files",
 *     key: "a b/c#1+2.png",
 * });
 * // "https://s3.eu-west-1.amazonaws.com/my-files/a%20b/c%231%2B2.png"
 * @see {@link signAwsRequest} Signs a request to the URL.
 * @see {@link presignAwsUrl} Makes the URL work without credentials.
 */
export function formatS3ObjectUrl({
    endpoint,
    bucket,
    key,
    addressing = "path",
}: FormatS3ObjectUrlArgumentsType): string {
    const url = readEndpoint(endpoint);
    assertBucket(bucket);
    const path = url.pathname.replace(/\/$/, "");
    const object = key === undefined ? "" : `/${encodeKey(key)}`;

    if (addressing === "path") {
        return `${url.protocol}//${url.host}${path}/${bucket}${object}`;
    }

    const origin = `${url.protocol}//${bucket}.${url.host}`;
    assertVirtualHost(origin);

    return `${origin}${path}${object || "/"}`;
}

/** Parses the endpoint, which may have a path but no query. */
function readEndpoint(endpoint: string): URL {
    const url = readUrl("formatS3ObjectUrl", "endpoint", endpoint, [
        "http",
        "https",
    ]);
    if (url.search !== "") {
        throw createArgumentError(
            "formatS3ObjectUrl",
            "endpoint",
            "a URL without a query",
            "one with a query",
        );
    }

    return url;
}

/** Rejects a bucket that is not a bucket name, or that is missing. */
function assertBucket(bucket: string): void {
    if (typeof bucket === "string" && /^[a-z0-9.-]{3,63}$/.test(bucket)) return;

    throw createArgumentError(
        "formatS3ObjectUrl",
        "bucket",
        "3 to 63 lowercase letters, digits, dots or hyphens",
        describeValue(bucket),
    );
}

/** Encodes each segment of a key that a URL can hold unchanged. */
function encodeKey(key: string): string {
    assertObjectKey("formatS3ObjectUrl", "key", key);
    const segments = key.split("/");
    if (segments.some((segment) => segment === "." || segment === "..")) {
        throw createArgumentError(
            "formatS3ObjectUrl",
            "key",
            'without a "." or ".." segment, which every URL parser removes',
            "one with such a segment",
        );
    }

    return segments.map(encodeUriText).join("/");
}

/** Rejects a host that takes no name in front of it, such as an IP address. */
function assertVirtualHost(origin: string): void {
    try {
        new URL(origin);
    } catch {
        throw createArgumentError(
            "formatS3ObjectUrl",
            "addressing",
            '"path" for this endpoint',
            '"virtual-host", which gives no valid host name',
        );
    }
}
