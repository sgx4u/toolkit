import { getDateTimeFormat, hasFiller } from "./intl-formatters.util.js";

/** The options that a run of one skeleton letter stands for, by its length. */
type FieldType = (length: number) => Intl.DateTimeFormatOptions | undefined;

const widths = [undefined, "numeric", "2-digit"] as const;
const texts = [undefined, "short", "short", "short", "long", "narrow"] as const;

/** Each letter that is read, the field it sets and what each length means. */
const fields: Record<string, [name: string, read: FieldType]> = {
    G: ["era", (length) => textField("era", length)],
    y: ["year", (length) => ({ year: length === 2 ? "2-digit" : "numeric" })],
    M: ["month", readMonth],
    L: ["month", readMonth],
    d: ["day", (length) => widthField("day", length)],
    E: ["weekday", (length) => textField("weekday", length)],
    e: ["weekday", readLocalWeekday],
    c: ["weekday", readLocalWeekday],
    a: ["dayPeriod", () => ({})],
    j: ["hour", (length) => widthField("hour", length)],
    h: ["hour", (length) => hourField(length, "h12")],
    H: ["hour", (length) => hourField(length, "h23")],
    K: ["hour", (length) => hourField(length, "h11")],
    k: ["hour", (length) => hourField(length, "h24")],
    m: ["minute", (length) => widthField("minute", length)],
    s: ["second", (length) => widthField("second", length)],
    S: ["fraction", readFraction],
    z: ["zone", (length) => zoneField(length, "short", "long")],
    v: ["zone", (length) => zoneField(length, "shortGeneric", "longGeneric")],
};

/**
 * Reads a date skeleton, without its `::`, into `Intl` options, or gives the
 * reason it is refused.
 */
export function readDateSkeleton(
    skeleton: string,
): Intl.DateTimeFormatOptions | string {
    const options: Intl.DateTimeFormatOptions = {};
    const seen = new Set<string>();

    for (const [run, letter = ""] of skeleton.matchAll(/(.)\1*/gsu)) {
        const field = fields[letter];
        const read = field?.[1](run.length);

        if (field === undefined || read === undefined || seen.has(field[0])) {
            return `The date skeleton part "${run.slice(0, 40)}" is not supported.`;
        }

        seen.add(field[0]);
        Object.assign(options, read);
    }

    if (seen.size === 0) return "The date skeleton is empty.";

    return findUnwritable(seen) ?? findFiller(options) ?? options;
}

/** Why `Intl` cannot write these fields together, when it cannot. */
function findUnwritable(seen: ReadonlySet<string>): string | undefined {
    // `Intl` has no AM or PM apart from an hour: it would leave it out.
    if (seen.has("dayPeriod") && !seen.has("hour")) {
        return 'The date skeleton part "a" needs an hour, such as ::ha.';
    }
    // With only an era or a zone, `Intl` adds a numeric date of its own.
    if ([...seen].every((name) => name === "era" || name === "zone")) {
        return "The date skeleton needs a date or time field beside the era or time zone.";
    }
    // With an era and a month alone, `Intl` leaves out the weekday or the
    // month, or writes filler text.
    if (
        seen.has("era") &&
        seen.has("month") &&
        !seen.has("year") &&
        !seen.has("day")
    ) {
        return "A date skeleton with an era and a month needs a year or a day.";
    }

    // `Intl` writes a time with a gap in it as filler text, leaves out the
    // fraction, or adds the second.
    const hasTime = seen.has("hour") || seen.has("minute");
    if (seen.has("fraction") && hasTime && !seen.has("second")) {
        return 'The date skeleton part "S" needs a second beside the hour or minute, such as ::mmssSSS.';
    }
    if (seen.has("hour") && seen.has("second") && !seen.has("minute")) {
        return "A date skeleton with an hour and a second needs a minute, such as ::hms.";
    }

    return undefined;
}

/**
 * Why the options are refused when `Intl` has no pattern for them, or leaves
 * the second out, as it does for `ssSv`.
 */
function findFiller(options: Intl.DateTimeFormatOptions): string | undefined {
    const format = getDateTimeFormat("en", options);
    const isSecondMissing =
        options.second !== undefined &&
        !format.formatToParts(0).some(({ type }) => type === "second");

    return isSecondMissing || hasFiller(format.format(0))
        ? "The date skeleton asks for fields Intl.DateTimeFormat cannot write together."
        : undefined;
}

/** `M` and `MM` are digits; three letters and more are names. */
function readMonth(length: number): Intl.DateTimeFormatOptions | undefined {
    const month = length < 3 ? widths[length] : texts[length];

    return month && { month };
}

/** `e` and `c` as words; `Intl` has no weekday number. */
function readLocalWeekday(
    length: number,
): Intl.DateTimeFormatOptions | undefined {
    return length < 3 ? undefined : textField("weekday", length);
}

/** A field written as words: short up to three letters, then long and narrow. */
function textField(
    name: "era" | "weekday",
    length: number,
): Intl.DateTimeFormatOptions | undefined {
    const text = texts[length];

    return text && { [name]: text };
}

/** An hour with a fixed clock. */
function hourField(
    length: number,
    hourCycle: "h11" | "h12" | "h23" | "h24",
): Intl.DateTimeFormatOptions | undefined {
    const field = widthField("hour", length);

    return field && { ...field, hourCycle };
}

/** A field written as digits: one letter or two. */
function widthField(
    name: "day" | "hour" | "minute" | "second",
    length: number,
): Intl.DateTimeFormatOptions | undefined {
    const width = widths[length];

    return width && { [name]: width };
}

/** One to three digits of a second. */
function readFraction(length: number): Intl.DateTimeFormatOptions | undefined {
    return length > 3
        ? undefined
        : { fractionalSecondDigits: length as 1 | 2 | 3 };
}

/** A time zone name, short up to three letters and long with four. */
function zoneField(
    length: number,
    short: "short" | "shortGeneric",
    long: "long" | "longGeneric",
): Intl.DateTimeFormatOptions | undefined {
    if (length > 4) return undefined;

    return { timeZoneName: length === 4 ? long : short };
}
