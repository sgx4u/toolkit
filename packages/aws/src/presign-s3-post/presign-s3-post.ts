import { encodeBase64 } from "@sgx4u/string";
import { signingAlgorithm } from "../constants/aws.constant.js";
import {
    assertObjectKey,
    createArgumentError,
    describeValue,
    readExpiresIn,
    readSigningScope,
    readUrl,
} from "../utils/argument.util.js";
import { assertPlainObject } from "../utils/object.util.js";
import { signWithScope } from "../utils/signature.util.js";
import type {
    PresignS3PostArgumentsType,
    PresignS3PostResultType,
} from "./presign-s3-post.type.js";

/** The field names a caller may not give, in lowercase. */
const reservedFieldNames = new Set([
    "key",
    "bucket",
    "file",
    "policy",
    "x-amz-algorithm",
    "x-amz-credential",
    "x-amz-date",
    "x-amz-security-token",
    "x-amz-signature",
]);
/** What S3 replaces with the name of the uploaded file. */
const filenameMark = "${filename}";

/**
 * Makes the fields of a form that lets a browser upload one file to Amazon S3
 * without credentials, limited in key, size and field values.
 *
 * Post the returned `fields` as `multipart/form-data` to the returned `url`,
 * then every `fieldPrefixes` field, which the page adds itself, and `file`
 * last. S3 refuses a form that breaks a limit or has a field the policy does
 * not name. Cloudflare R2 does not support POST uploads; use a presigned PUT
 * there.
 *
 * @throws {RangeError} The promise rejects when an argument could not give a
 * working form: see the fields of the arguments. No message holds a secret, a
 * token or a URL.
 * @throws {Error} The promise rejects when `crypto.subtle` is missing.
 *
 * @example
 * await presignS3Post({
 *     accessKeyId: "AKIAIOSFODNN7EXAMPLE",
 *     secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
 *     region: "us-east-1",
 *     now: Date.UTC(2015, 11, 29),
 *     url: "https://sigv4examplebucket.s3.amazonaws.com/",
 *     bucket: "sigv4examplebucket",
 *     keyPrefix: "user/user1/",
 *     maxBytes: 10_485_760,
 *     fieldPrefixes: { "Content-Type": "image/" },
 * });
 * // {
 * //     url: "https://sigv4examplebucket.s3.amazonaws.com/",
 * //     fields: {
 * //         key: "user/user1/${filename}",
 * //         "x-amz-algorithm": "AWS4-HMAC-SHA256",
 * //         "x-amz-credential": "AKIAIOSFODNN7EXAMPLE/20151229/us-east-1/s3/aws4_request",
 * //         "x-amz-date": "20151229T000000Z",
 * //         policy: "eyJleHBpcmF0aW9uIjoi…",
 * //         "x-amz-signature": "4fb83f7d353914c4871683df7f3af202057c1ec3bddf9ad39910d14571a86821",
 * //     },
 * // }
 * @see {@link presignAwsUrl} Writes a URL for one upload with PUT.
 * @see {@link formatS3ObjectUrl} Writes the URL of a bucket.
 */
export async function presignS3Post({
    url,
    bucket,
    key,
    keyPrefix,
    maxBytes,
    minBytes = 0,
    expiresIn,
    fields = {},
    fieldPrefixes = {},
    ...credentials
}: PresignS3PostArgumentsType): Promise<PresignS3PostResultType> {
    const scope = readSigningScope("presignS3Post", credentials, "s3");
    const action = readAction(url);
    assertBucket(bucket);
    const keyCondition = readKeyCondition(key, keyPrefix);
    assertSizes(minBytes, maxBytes);
    const lifetime = readExpiresIn("presignS3Post", expiresIn);
    const names = new Set<string>();
    const exact = readFields("fields", fields, names);
    const prefixes = readFields("fieldPrefixes", fieldPrefixes, names);

    const signed: [string, string][] = [
        ["x-amz-algorithm", signingAlgorithm],
        ["x-amz-credential", `${scope.accessKeyId}/${scope.credentialScope}`],
        ["x-amz-date", scope.amzDate],
    ];
    if (scope.sessionToken !== undefined) {
        signed.push(["x-amz-security-token", scope.sessionToken]);
    }

    const policy = encodeBase64(
        writePolicy({
            expiration: new Date(scope.time + lifetime * 1000).toISOString(),
            conditions: [
                { bucket },
                keyCondition,
                ["content-length-range", minBytes, maxBytes],
                ...exact
                    .filter(([name]) => !isIgnored(name))
                    .map(([name, value]) => ({ [name]: value })),
                ...prefixes
                    .filter(([name]) => !isIgnored(name))
                    .map(([name, value]) => ["starts-with", `$${name}`, value]),
                ...signed.map(([name, value]) => ({ [name]: value })),
            ],
        }),
    );

    return {
        url: action,
        fields: Object.fromEntries([
            ["key", key ?? `${keyPrefix}${filenameMark}`],
            ...exact,
            ...signed,
            ["policy", policy],
            ["x-amz-signature", await signWithScope(scope, policy)],
        ]),
    };
}

/** Gives the URL the form is posted to. */
function readAction(url: string): string {
    const parsed = readUrl("presignS3Post", "url", url, ["http", "https"]);
    if (parsed.search !== "") {
        throw createArgumentError(
            "presignS3Post",
            "url",
            "a URL without a query",
            "one with a query",
        );
    }

    return `${parsed.origin}${parsed.pathname}`;
}

/** Rejects a bucket that is empty or missing. */
function assertBucket(bucket: string): void {
    if (typeof bucket === "string" && bucket !== "") return;

    throw createArgumentError(
        "presignS3Post",
        "bucket",
        "the name of the bucket",
        describeValue(bucket),
    );
}

/** Gives the condition of the policy on the key. */
function readKeyCondition(
    key: string | undefined,
    keyPrefix: string | undefined,
): { key: string } | [string, string, string] {
    const name = key === undefined ? "keyPrefix" : "key";
    const text = (key ?? keyPrefix) as string;
    assertObjectKey("presignS3Post", name, text);
    assertOneLine(name, text);
    if (text.includes(filenameMark)) {
        throw createArgumentError(
            "presignS3Post",
            name,
            `without "${filenameMark}"`,
            "text that holds it",
        );
    }

    return key === undefined ? ["starts-with", "$key", text] : { key: text };
}

/** Rejects limits that no file, or no sensible file, can meet. */
function assertSizes(minBytes: number, maxBytes: number): void {
    if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
        throw createArgumentError(
            "presignS3Post",
            "maxBytes",
            "a whole number of 1 or more",
            String(maxBytes),
        );
    }

    if (
        !Number.isSafeInteger(minBytes) ||
        minBytes < 0 ||
        minBytes > maxBytes
    ) {
        throw createArgumentError(
            "presignS3Post",
            "minBytes",
            "a whole number from 0 to maxBytes",
            String(minBytes),
        );
    }
}

/**
 * Checks one list of fields and gives its entries. `names` holds the names of
 * the lists already read, in lowercase, and gets those of this one.
 */
function readFields(
    argument: string,
    list: Readonly<Record<string, string>>,
    names: Set<string>,
): [name: string, value: string][] {
    assertPlainObject("presignS3Post", argument, list);

    return Object.entries(list).map(([name, value]) => {
        const lower = name.toLowerCase();
        if (names.has(lower) || reservedFieldNames.has(lower)) {
            throw createArgumentError(
                "presignS3Post",
                argument,
                names.has(lower)
                    ? "named once each, ignoring case"
                    : "without a field the function sets, bucket or file",
                lower,
            );
        }

        names.add(lower);
        // JSON would drop a missing value, and leave its field without a limit.
        if (typeof value !== "string" || /\p{Surrogate}/u.test(value)) {
            throw createArgumentError(
                "presignS3Post",
                argument,
                "well-formed text values",
                describeValue(value),
            );
        }

        if (!isIgnored(name)) assertOneLine(argument, value);

        return [name, value];
    });
}

/** Tells whether S3 leaves a field out of the policy check. */
function isIgnored(name: string): boolean {
    return name.toLowerCase().startsWith("x-ignore-");
}

/**
 * Writes the policy as JSON with a dollar sign of a text as `\u0024`, because S3
 * asks for an escape and its other form, `\$`, is not JSON. The one before a
 * field name in `starts-with` stays plain.
 */
function writePolicy(policy: object): string {
    // No JSON text value can hold this unescaped quote and bracket.
    return JSON.stringify(policy)
        .replaceAll("$", "\\u0024")
        .replaceAll('["starts-with","\\u0024', '["starts-with","$');
}

/**
 * Rejects a line break, which a form sends as CR and LF, so that S3 would
 * compare another text than the signed one.
 */
function assertOneLine(argument: string, text: string): void {
    if (!/[\r\n]/.test(text)) return;

    throw createArgumentError(
        "presignS3Post",
        argument,
        "without a line break",
        "text that holds one",
    );
}
