import type { AwsSigningScopeType } from "../types/aws.type.js";

/** The first millisecond of the year 10000, which `x-amz-date` cannot hold. */
export const endOfYear9999: number = 253_402_300_800_000;
const longestExpiry = 604_800;
const longestKeyBytes = 1024;

/** What every signer needs from its scope, checked. */
export type SigningScope = {
    accessKeyId: string;
    secretAccessKey: string;
    /** `undefined` when the credentials are not temporary. */
    sessionToken: string | undefined;
    region: string;
    service: string;
    /** The moment in milliseconds. */
    time: number;
    /** The moment as `x-amz-date` writes it, such as `20130524T000000Z`. */
    amzDate: string;
    /** The credential scope, such as `20130524/us-east-1/s3/aws4_request`. */
    credentialScope: string;
};

/**
 * Builds the error of an argument that would give a wrong result. `received`
 * describes the value and never quotes a text the caller passed, because a
 * misplaced secret would be in it.
 */
export function createArgumentError(
    functionName: string,
    name: string,
    requirement: string,
    received: string,
): RangeError {
    return new RangeError(
        `${functionName}: ${name} must be ${requirement}, received ${received}`,
    );
}

/**
 * Says what a wrong text argument is, without quoting it. The text can be
 * missing, because it often comes from an environment variable.
 */
export function describeValue(value: unknown): string {
    if (value === "") return "an empty string";
    if (typeof value === "string") return "a string with other characters";

    return value === null ? "null" : typeof value;
}

/**
 * Checks the credentials, region, service and moment of a signature.
 *
 * @throws {RangeError} When one of them would not give a valid signature.
 */
export function readSigningScope(
    functionName: string,
    {
        accessKeyId,
        secretAccessKey,
        sessionToken,
        region,
        now = Date.now(),
    }: AwsSigningScopeType,
    service: string,
): SigningScope {
    if (!isVisibleAscii(accessKeyId) || /[/,]/.test(accessKeyId)) {
        throw createArgumentError(
            functionName,
            "accessKeyId",
            'visible ASCII without "/" or ","',
            describeValue(accessKeyId),
        );
    }

    if (!secretAccessKey || /^\s|\s$/.test(secretAccessKey)) {
        throw createArgumentError(
            functionName,
            "secretAccessKey",
            "non-empty text without whitespace at either end",
            secretAccessKey
                ? "one with whitespace at an end"
                : describeValue(secretAccessKey),
        );
    }

    if (sessionToken && !isVisibleAscii(sessionToken)) {
        throw createArgumentError(
            functionName,
            "sessionToken",
            "visible ASCII without spaces",
            describeValue(sessionToken),
        );
    }

    assertScopeName(functionName, "region", region);
    assertScopeName(functionName, "service", service);
    const time = readTime(functionName, now);
    const amzDate = `${new Date(time).toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;

    return {
        accessKeyId,
        secretAccessKey,
        sessionToken: sessionToken || undefined,
        region,
        service,
        time,
        amzDate,
        credentialScope: `${amzDate.slice(0, 8)}/${region}/${service}/aws4_request`,
    };
}

/**
 * Gives the lifetime of a presigned URL or form in seconds.
 *
 * @throws {RangeError} When it is not a whole number from 1 to 604800.
 */
export function readExpiresIn(functionName: string, expiresIn = 900): number {
    if (
        Number.isInteger(expiresIn) &&
        expiresIn >= 1 &&
        expiresIn <= longestExpiry
    ) {
        return expiresIn;
    }

    throw createArgumentError(
        functionName,
        "expiresIn",
        `a whole number of seconds from 1 to ${longestExpiry}`,
        String(expiresIn),
    );
}

/**
 * Parses a URL and drops nothing but what `URL` itself normalises.
 *
 * @throws {RangeError} When it is not an absolute URL of one of the protocols,
 * holds a user or password, or holds a lone surrogate.
 */
export function readUrl(
    functionName: string,
    name: string,
    text: string,
    protocols: readonly string[],
): URL {
    const requirement = `an absolute ${protocols.slice(0, -1).join(", ")} or ${protocols.at(-1)} URL`;
    let url: URL;
    try {
        url = new URL(text);
    } catch {
        throw createArgumentError(
            functionName,
            name,
            requirement,
            "text that is not an absolute URL",
        );
    }

    if (!protocols.includes(url.protocol.slice(0, -1))) {
        throw createArgumentError(
            functionName,
            name,
            requirement,
            "another protocol",
        );
    }

    if (url.username !== "" || url.password !== "") {
        throw createArgumentError(
            functionName,
            name,
            "a URL without a user or password",
            "one with them",
        );
    }

    // `URL` writes U+FFFD for a lone surrogate, which names another object.
    if (/\p{Surrogate}/u.test(text)) {
        throw createArgumentError(
            functionName,
            name,
            "well-formed Unicode",
            "a lone surrogate",
        );
    }

    return url;
}

/**
 * Rejects an object key that Amazon S3 cannot hold as it is written.
 *
 * @throws {RangeError} When it is empty, over 1024 bytes of UTF-8 or holds a
 * lone surrogate.
 */
export function assertObjectKey(
    functionName: string,
    name: string,
    key: string,
): void {
    if (key === "" || /\p{Surrogate}/u.test(key)) {
        throw createArgumentError(
            functionName,
            name,
            "non-empty well-formed text",
            key === "" ? "an empty string" : "a lone surrogate",
        );
    }

    const bytes = new TextEncoder().encode(key).length;
    if (bytes <= longestKeyBytes) return;

    throw createArgumentError(
        functionName,
        name,
        `at most ${longestKeyBytes} bytes of UTF-8`,
        `${bytes} bytes`,
    );
}

/**
 * Tells whether a value is a non-empty text of visible ASCII. The type is
 * checked, because a pattern reads `undefined` as the text `"undefined"`.
 */
function isVisibleAscii(value: unknown): boolean {
    return typeof value === "string" && /^[!-~]+$/.test(value);
}

/**
 * Rejects a region or service that would break the credential scope, or that
 * is missing.
 */
function assertScopeName(
    functionName: string,
    name: string,
    value: string,
): void {
    if (typeof value === "string" && /^[\w-]+$/.test(value)) return;

    throw createArgumentError(
        functionName,
        name,
        'letters, digits, "_" or "-"',
        describeValue(value),
    );
}

/** Gives a moment in milliseconds that `x-amz-date` can hold. */
function readTime(functionName: string, now: Date | number): number {
    const time = typeof now === "number" ? now : now.getTime();
    if (time >= 0 && time < endOfYear9999) return time;

    throw createArgumentError(
        functionName,
        "now",
        "a valid moment in the years 1970 to 9999",
        String(time),
    );
}
