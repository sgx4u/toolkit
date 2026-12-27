// A year of this or the last century, a month and a day.
const year = /* @__PURE__ */ (() => String.raw`(?:19|20)\d\d`)();
const month = /* @__PURE__ */ (() => String.raw`(?:0?[1-9]|1[0-2])`)();
const day = /* @__PURE__ */ (() => String.raw`(?:0?[1-9]|[12]\d|3[01])`)();
// The time that may follow a date, also in the name of a log file.
const timeAfterDate = /* @__PURE__ */ (() =>
    String.raw`(?:(?:[T _-]|, ?| at )(?:\d{6}(?!\d)|(?:[01]\d|2[0-3])(?:[.:h-][0-5]\d){1,2}(?:[.,]\d+)?))?`)();

// Every expression is linear: a run can only be entered at its start, or the
// match has a fixed longest length.
const dateShape = /* @__PURE__ */ (() =>
    new RegExp(
        String.raw`(?<!\d[-./]?)(?:${year}([-./])${month}\1${day}|(?:${day}([-./])${month}|${month}([-./])${day})(?:\2|\3)(?:${year}|\d\d)|${year}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]))${timeAfterDate}(?![-./]?\d)`,
        "g",
    ))();
const clockShape =
    /(?<!\d)(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:[.,]\d+)?)?(?!\d)/g;
const dottedHoursShape =
    /(?<![\d.])(?:[01]?\d|2[0-3])\.[0-5]\d[ \t]*[-–][ \t]*(?:[01]?\d|2[0-3])\.[0-5]\d(?![\d.])/g;
// Seconds or a place with four or more decimals.
const decimalShape = /(?<![\d.])\d+\.\d{4,}(?!\.?\d)/g;
const dottedShape = /(?<![\d.])\d+(?:\.\d+){2,}(?!\.?\d)/g;
const hyphenatedShape = /(?<!\d-?)\d+(?:-\d+)+(?!-?\d)/g;
// Segments of the path of a URL, or of a path such as `/api/users`, except
// after `wa.me`, where the path is a phone number.
const pathShape =
    /(?:(?<=:\/\/(?!wa\.me\/)[^\s/?#]{1,255})|(?<![\w/.:-])(?=\/[A-Za-z][\w-]*\/))\/[^\s?#"'<>]*/g;
// A number between colons, as the account of an AWS ARN, or between the dots
// of a file name, as in `main.67413879.chunk.js`.
const fieldShape =
    /(?<=:)\d{8,}(?=:)|(?<=[A-Za-z][-_.])\d+(?:[-_]\d+)*(?=\.[a-z])/g;
// Words joined by hyphens, one of them of letters and digits, as in an AWS
// trace id.
const joinedShape = /(?<![\w-])[A-Za-z\d]+(?:-[A-Za-z\d]+)+/g;
const mixedPart = /(?:^|-)(?=[a-f]*\d)(?=\d*[a-f])[\da-f]{8,}(?:-|$)/i;
// A year and a running number, as in `2024-000123` or `2024/15/000981`.
const serialShape =
    /(?<!\d[-./]?)(?:19|20)\d\d(?:[-./]\d{1,3})?[-./](?:0\d{3,}|\d{5,})(?![-./]?\d)/g;
// Digits after a word that says they are not a phone, and digits joined by
// marks after `#`.
const labelledShape =
    /(?=\d)(?<=\b(?:SKU|INV|ORD|PO|Ref|REF|ref|Order|ORDER|order|Invoice|INVOICE|invoice|Ticket|TICKET|ticket)\b(?:[ \t]+(?:no|No|number|id|ID)\b)?(?:[ \t]*[.:#-])?(?:[ \t]*#)?[ \t]*)(?:\d+(?:[-./]\d+)+|\d{5,})|(?=\d)(?<=#[ \t]*)\d+(?:[-./]\d+)+/g;
const spacedThousandsShape =
    /(?<!\d[ .]?)\d{1,3}(?:(?: \d{3}){2,}|(?:\.\d{3}){2,})(?![ .]?\d)/g;
const pricedShape =
    /(?=\d)(?<=(?:[$€£₹¥]|\b(?:INR|USD|EUR|GBP|Rs\.?))[ \t]*)\d+(?:[ .,]\d{2,3})*(?!\d)/g;
// Seconds or milliseconds since 1970, from 2017 to 2033.
const epochShape = /(?<![\d+])1[5-9](?:\d{8}|\d{11})(?!\d)/g;

const uuidShape =
    /(?<![\dA-Fa-f])[\dA-Fa-f]{8}(?:-[\dA-Fa-f]{4}){3}-[\dA-Fa-f]{12}(?![\dA-Fa-f])/g;
// A date and a time in one run: `yyyymmddHHmm`, with seconds or milliseconds.
const compactDateTimeShape = /* @__PURE__ */ (() =>
    new RegExp(
        String.raw`(?<![\d+])${year}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:[01]\d|2[0-3])[0-5]\d(?:[0-5]\d(?:\d{3})?)?(?!\d)`,
        "g",
    ))();

// A run too long to be a phone number, which holds 15 digits at most, more
// only after the dialling prefix `00`.
const longRunShape = /(?<![\d+])(?!00)\d{16,}/g;
// The most digits a phone number holds.
const mostPhoneDigits = 15;

/**
 * Writes `|` over the UUIDs and the compact date-times of a text, so that no
 * part of one is read as a number of a person or a card. The length stays.
 *
 * @example
 * hideIdentifiers("at 202412241030") // "at ||||||||||||"
 */
export function hideIdentifiers(text: string): string {
    return text.replace(uuidShape, cover).replace(compactDateTimeShape, cover);
}

/**
 * Writes `|` over the dates, times, versions, IP addresses, decimals, amounts,
 * reference numbers, URL paths and other parts of identifiers of a text, so
 * that none is read as a phone number. The length stays, so an index into the
 * result is an index into `text`.
 *
 * @example
 * hideMachineText("at 10:30") // "at |||||"
 */
export function hideMachineText(text: string): string {
    return [
        pathShape,
        fieldShape,
        dateShape,
        clockShape,
        dottedHoursShape,
        serialShape,
        labelledShape,
        pricedShape,
        epochShape,
        longRunShape,
        decimalShape,
    ]
        .reduce((hidden, shape) => hidden.replace(shape, cover), text)
        .replace(joinedShape, (value) =>
            mixedPart.test(value) ? cover(value) : value,
        )
        .replace(dottedShape, (value) =>
            isVersionOrAddress(value) ? cover(value) : value,
        )
        .replace(spacedThousandsShape, (value, offset: number, all: string) =>
            isAmount(value, all.slice(offset + value.length))
                ? cover(value)
                : value,
        )
        .replace(hyphenatedShape, (value) =>
            value.replaceAll("-", "").length > mostPhoneDigits
                ? cover(value)
                : value,
        );
}

/** As many `|` as `value` has characters. */
function cover(value: string): string {
    return "|".repeat(value.length);
}

/**
 * Whether dotted numbers are a version or an IPv4 address. A version has a
 * group of one digit after the first, or four groups or more with a long one.
 * A number that starts with `0` is not an address.
 */
function isVersionOrAddress(value: string): boolean {
    const groups = value.split(".");
    const isAddress =
        groups.length === 4 &&
        !value.startsWith("0") &&
        groups.every((group) => group.length <= 3 && Number(group) <= 255);
    const hasShortGroup = groups.slice(1).some((group) => group.length === 1);
    const hasLongGroup =
        groups.length > 3 && groups.some((group) => group.length > 4);

    return isAddress || hasShortGroup || hasLongGroup;
}

/** Whether numbers in groups of three are an amount: `000` or cents end it. */
function isAmount(value: string, after: string): boolean {
    return value.endsWith("000") || /^[.,]\d\d(?!\d)/.test(after);
}
