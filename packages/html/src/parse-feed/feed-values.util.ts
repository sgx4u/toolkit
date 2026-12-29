import { unescapeHtmlEntities } from "../unescape-html-entities/unescape-html-entities.js";
import {
    parseIsoDate,
    parseIsoDateTime,
    parseRfc2822Date,
} from "@sgx4u/date-time";
import type { FeedAttachmentType, FeedAuthorType } from "../types/feed.type.js";

/** An object whose fields may still be `undefined`. */
export type LooseType<Value> = { [Key in keyof Value]: Value[Key] | undefined };

/** No date is written longer than this. */
const maximumDateLength = 100;

/**
 * A copy without the fields that say nothing: `undefined`, `""`, an empty list
 * and an empty object. The result is `undefined` when nothing is left.
 */
export function compact<Value extends object>(
    value: LooseType<Value>,
): Value | undefined {
    const entries = Object.entries(value).filter(
        ([, field]) =>
            field !== undefined &&
            field !== "" &&
            !(Array.isArray(field) && field.length === 0),
    );

    return entries.length === 0
        ? undefined
        : (Object.fromEntries(entries) as Value);
}

/** The values that are there. */
export function present<Value>(values: (Value | undefined)[]): Value[] {
    return values.filter((value) => value !== undefined);
}

/**
 * A date as feeds write it: RFC 822 with its usual faults, or ISO 8601, also
 * with spaces for the `T` and before the zone. A date without a time is
 * midnight UTC, and a time without a zone is not read.
 */
export function readDate(text: string | undefined): Date | undefined {
    const value = text?.trim();
    if (value === undefined || value.length > maximumDateLength) {
        return undefined;
    }

    // The weekday is often wrong, and it adds nothing to the date.
    const rfc = value
        .replace(/^(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?\s*,?\s*/i, "")
        .replace(
            /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]+\b/i,
            "$1",
        )
        .replace(/\s(?=\d:\d\d)/, " 0")
        .replace(/\sGMT(?=[+-]\d)/i, " ")
        .replace(/\s(?:UTC|Z)$/i, " +0000")
        .replace(/\s([+-]\d\d):(\d\d)$/, " $1$2");
    const iso = value
        .replace(/^(\d{4}-\d\d-\d\d) (?=\d)/, "$1T")
        .replace(/ ?(?:UTC|GMT)$/i, "Z")
        .replace(/ (?=Z$|[+-]\d\d(?::?\d\d)?$)/i, "")
        .replace(/(T\d\d:\d\d(?::\d\d(?:\.\d+)?)?[+-]\d\d)$/i, "$1:00");

    return (
        parseRfc2822Date(rfc) ??
        parseIsoDateTime(iso) ??
        parseIsoDate({ value, timeZone: "UTC" })
    );
}

/** Decodes once the references a title still has after XML, as `&#8217;`. */
export function decodeTitle(text: string): string {
    return text.replaceAll(
        /&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi,
        (reference) => decodeReference(reference),
    );
}

/** The character of a reference, or the reference when HTML knows none. */
export function decodeReference(reference: string): string {
    const decoded = unescapeHtmlEntities(reference);

    // HTML reads a few names without `;`, so `&notit;` would give `¬it;`.
    return decoded.length > 1 && decoded.endsWith(";") ? reference : decoded;
}

/** An author written as `email (Name)`, `Name <email>`, an email or a name. */
export function readAuthorText(text: string): FeedAuthorType | undefined {
    const value = text.trim();
    if (value === "") return undefined;

    const first = /^([^\s()<>@]+@[^\s()<>]+)\s*(?:\(([\s\S]*)\))?$/.exec(value);
    if (first !== null) {
        return compact<FeedAuthorType>({
            name: first[2]?.trim(),
            email: first[1],
        });
    }

    return readNameFirst(value) ?? { name: value };
}

/** `Name (email)` and `Name <email>`. */
function readNameFirst(value: string): FeedAuthorType | undefined {
    const close = value.at(-1);
    if (close !== ")" && close !== ">") return undefined;
    const open = value.lastIndexOf(close === ")" ? "(" : "<");
    const email = value.slice(open + 1, -1).trim();
    if (open === -1 || !/^[^\s()<>@]+@[^\s()<>]+$/.test(email)) {
        return undefined;
    }

    return compact<FeedAuthorType>({
        name: value.slice(0, open).trim(),
        email,
    });
}

/** Merges attachments of the same address. The first value of a field stays. */
export function mergeAttachments(
    attachments: FeedAttachmentType[],
): FeedAttachmentType[] {
    const byUrl = new Map<string, FeedAttachmentType>();
    for (const attachment of attachments) {
        const known = byUrl.get(attachment.url);
        byUrl.set(
            attachment.url,
            known === undefined ? attachment : { ...attachment, ...known },
        );
    }

    return [...byUrl.values()];
}

/** The first attachment that is a picture. */
export function findImageAttachment(
    attachments: FeedAttachmentType[],
): string | undefined {
    return attachments.find((attachment) =>
        attachment.mimeType?.toLowerCase().startsWith("image/"),
    )?.url;
}

/** A whole number of 1 or more, as an episode or a size is written. */
export function readPositiveInteger(
    text: string | undefined,
): number | undefined {
    const value = text?.trim() ?? "";
    const number = Number(value);

    return /^\d+$/.test(value) && number > 0 && Number.isSafeInteger(number)
        ? number
        : undefined;
}

/** A duration written as `1801`, `30:01` or `1:02:03`, in seconds. */
export function readDuration(text: string): number | undefined {
    const match = /^(?:(?:(\d{1,9}):)?(\d{1,9}):)?(\d{1,9}(?:\.\d+)?)$/.exec(
        text.trim(),
    );
    if (match === null) return undefined;
    const [, hours = "0", minutes = "0", seconds] = match;

    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** Apple counts only `yes`: any other word says no. */
export function readYes(text: string): boolean | undefined {
    return text === "" ? undefined : text.toLowerCase() === "yes";
}

/** `yes` or `no` as Apple and the Podcast Index write it. */
export function readFlag(text: string): boolean | undefined {
    const value = text.toLowerCase();
    if (value === "yes" || value === "true" || value === "explicit")
        return true;

    return value === "no" || value === "false" || value === "clean"
        ? false
        : undefined;
}
