import { s3Services } from "../constants/aws.constant.js";
import {
    createArgumentError,
    describeValue,
    readUrl,
} from "./argument.util.js";
import { assertPlainObject } from "./object.util.js";
import { encodeUriText } from "./uri.util.js";

/** The query names a signature is written in, in lowercase. */
const signatureNames = new Set([
    "x-amz-algorithm",
    "x-amz-credential",
    "x-amz-date",
    "x-amz-expires",
    "x-amz-signedheaders",
    "x-amz-signature",
    "x-amz-security-token",
]);

/** The headers the signers set themselves. */
const ownHeaderNames = new Set([
    "host",
    "authorization",
    "x-amz-date",
    "x-amz-security-token",
    "x-amz-content-sha256",
]);

/** A URL split into what is sent and what is signed. */
export type RequestUrl = {
    origin: string;
    /** `url.host`, which keeps a port that is not the default one. */
    host: string;
    /** The path of the URL that is sent. */
    sentPath: string;
    /** The path as it stands in the canonical request. */
    canonicalPath: string;
    /** The query parameters, encoded, in the order they were written. */
    parameters: [name: string, value: string][];
};

/**
 * Reads the URL of a request and encodes its path and query as the service
 * reads them.
 *
 * @throws {RangeError} When the URL cannot be signed.
 */
export function readRequestUrl(
    functionName: string,
    text: string,
    service: string,
    protocols: readonly string[],
): RequestUrl {
    const url = readUrl(functionName, "url", text, protocols);
    const decode = (part: string): string => decodeUrlPart(functionName, part);
    const paths = s3Services.has(service)
        ? encodeS3Path(functionName, decode(url.pathname))
        : encodePath(url.pathname.split("/").map(decode));

    return {
        origin: `${url.protocol}//${url.host}`,
        host: url.host,
        ...paths,
        parameters: readParameters(functionName, url.search.slice(1)),
    };
}

/** Sorts encoded parameters by name, then value, and joins them. */
export function formatQuery(
    parameters: readonly [name: string, value: string][],
): string {
    return [...parameters]
        .sort(
            (first, second) =>
                compareText(first[0], second[0]) ||
                compareText(first[1], second[1]),
        )
        .map(([name, value]) => `${name}=${value}`)
        .join("&");
}

/**
 * Checks the headers of a request and gives them with lowercase names, in the
 * order they were given.
 *
 * @throws {RangeError} When the headers are not a plain object, a name is not a
 * token, is repeated or is one the signer sets, or a value holds other than
 * visible ASCII, spaces and tabs.
 */
export function readHeaders(
    functionName: string,
    headers: Readonly<Record<string, string>> = {},
): [name: string, value: string][] {
    assertPlainObject(functionName, "headers", headers);
    const names = new Set<string>();

    return Object.entries(headers).map(([given, value]) => {
        if (!isToken(given)) {
            throw createArgumentError(
                functionName,
                "headers",
                "named with header tokens",
                "a name with other characters",
            );
        }

        const name = given.toLowerCase();
        if (names.has(name) || ownHeaderNames.has(name)) {
            throw createArgumentError(
                functionName,
                "headers",
                names.has(name)
                    ? "named once each, ignoring case"
                    : "without a header the function sets",
                name,
            );
        }

        names.add(name);
        if (!/^[\t -~]*$/.test(value)) {
            throw createArgumentError(
                functionName,
                `headers.${name}`,
                "visible ASCII, spaces and tabs",
                "a string with other characters",
            );
        }

        return [name, value];
    });
}

/**
 * Writes the canonical header lines and the list of signed names: sorted, each
 * value trimmed with its runs of whitespace made one space.
 */
export function formatCanonicalHeaders(
    headers: readonly [name: string, value: string][],
): { canonicalHeaders: string; signedHeaders: string } {
    const sorted = [...headers].sort((first, second) =>
        compareText(first[0], second[0]),
    );

    return {
        canonicalHeaders: sorted
            .map(
                ([name, value]) =>
                    `${name}:${value.trim().replace(/\s+/g, " ")}\n`,
            )
            .join(""),
        signedHeaders: sorted.map(([name]) => name).join(";"),
    };
}

/**
 * Gives the method in uppercase.
 *
 * @throws {RangeError} When it is not an HTTP token.
 */
export function readMethod(functionName: string, method = "GET"): string {
    if (isToken(method)) return method.toUpperCase();

    throw createArgumentError(
        functionName,
        "method",
        "an HTTP method",
        describeValue(method),
    );
}

/** Tells whether a text is an HTTP token. */
function isToken(text: string): boolean {
    return /^[!#$%&'*+.^_`|~\w-]+$/.test(text);
}

/** Decodes the percent-encoding of a part of a URL. */
function decodeUrlPart(functionName: string, part: string): string {
    try {
        return decodeURIComponent(part);
    } catch {
        throw createArgumentError(
            functionName,
            "url",
            "percent-encoded as valid UTF-8",
            'a "%" that does not start such a byte',
        );
    }
}

/**
 * Encodes a decoded S3 path once: every `/` in it separates, and the same text
 * is sent and signed.
 */
function encodeS3Path(
    functionName: string,
    path: string,
): { sentPath: string; canonicalPath: string } {
    const segments = path.split("/");
    // `fetch` removes such a segment, so another object would be asked for.
    if (segments.some((segment) => segment === "." || segment === "..")) {
        throw createArgumentError(
            functionName,
            "url",
            'a path without a "." or ".." segment',
            "one with such a segment",
        );
    }

    const sentPath = segments.map(encodeUriText).join("/");

    return { sentPath, canonicalPath: sentPath };
}

/**
 * Encodes the segments of the path of another service. The signature is over
 * the sent path with `//` collapsed and every segment encoded again.
 */
function encodePath(segments: string[]): {
    sentPath: string;
    canonicalPath: string;
} {
    const sentPath = segments.map(encodeUriText).join("/");

    return {
        sentPath,
        canonicalPath: sentPath
            .replace(/\/{2,}/g, "/")
            .split("/")
            .map(encodeUriText)
            .join("/"),
    };
}

/** Splits a query into decoded and encoded again names and values. */
function readParameters(
    functionName: string,
    query: string,
): [name: string, value: string][] {
    const parameters: [string, string][] = [];
    for (const part of query.split("&")) {
        if (part === "") continue;
        const equals = part.indexOf("=");
        const end = equals === -1 ? part.length : equals;
        const [name, value] = [part.slice(0, end), part.slice(end + 1)].map(
            (text) => decodeUrlPart(functionName, text.replace(/\+/g, " ")),
        ) as [string, string];
        if (signatureNames.has(name.toLowerCase())) {
            throw createArgumentError(
                functionName,
                "url",
                "without the query parameters of a signature",
                "a URL that is already signed",
            );
        }

        parameters.push([encodeUriText(name), encodeUriText(value)]);
    }

    return parameters;
}

/** Orders two texts by their code units. */
function compareText(first: string, second: string): number {
    if (first < second) return -1;

    return first > second ? 1 : 0;
}
