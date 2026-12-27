import { isFullHttpUrl } from "./http-url.util.js";

/** Who writes, for the message of a `RangeError`. */
export type WriterType = "formatRssFeed" | "formatAtomFeed" | "formatJsonFeed";

/** Throws the `RangeError` of a value that cannot be written. */
export function failValue({
    writer,
    name,
    requirement,
    value,
}: {
    writer: WriterType;
    name: string;
    requirement: string;
    value: unknown;
}): never {
    const received =
        typeof value === "string" ? JSON.stringify(value) : String(value);

    throw new RangeError(
        `${writer}: ${name} must be ${requirement}, received ${received}`,
    );
}

/**
 * The address to write, which must be absolute `http` or `https` when given.
 * Whitespace at the end is dropped, and other spaces and control characters are
 * percent-encoded. The rest is kept as it is.
 */
export function writeAddress(
    writer: WriterType,
    name: string,
    value: string | undefined,
): string | undefined {
    if (value === undefined) return value;
    const address = value
        .trimEnd()
        .replaceAll(/[\s\p{Cc}]+/gu, encodeURIComponent);
    // Read after encoding, as a URL parser drops a line break in the host.
    if (isFullHttpUrl(address)) return address;

    return failValue({
        writer,
        name,
        requirement: "an absolute http or https URL",
        value,
    });
}

/** The date, which must be one both date formats can write when given. */
export function checkDate(
    writer: WriterType,
    name: string,
    value: Date | undefined,
): Date | undefined {
    if (value === undefined) return value;
    const year = value.getUTCFullYear();
    if (year >= 0 && year <= 9999) return value;

    return failValue({
        writer,
        name,
        requirement: "a valid Date of the years 0 to 9999",
        value,
    });
}

/** The count, which must be a whole number of at least `minimum` when given. */
export function checkCount({
    writer,
    name,
    value,
    minimum,
}: {
    writer: WriterType;
    name: string;
    value: number | undefined;
    minimum: number;
}): number | undefined {
    if (
        value === undefined ||
        (Number.isSafeInteger(value) && value >= minimum)
    ) {
        return value;
    }

    return failValue({
        writer,
        name,
        requirement: `a whole number of ${String(minimum)} or more`,
        value,
    });
}

/** The duration, which must be a finite number of 0 or more when given. */
export function checkDuration(
    writer: WriterType,
    name: string,
    value: number | undefined,
): number | undefined {
    if (value === undefined || (Number.isFinite(value) && value >= 0)) {
        return value;
    }

    return failValue({
        writer,
        name,
        requirement: "a number of 0 or more",
        value,
    });
}
