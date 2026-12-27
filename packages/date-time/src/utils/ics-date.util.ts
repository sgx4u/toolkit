import { dateFromInstant } from "./date-input.util.js";
import { padTwoDigits } from "./english-names.util.js";
import { escapeIcsParameter } from "./ics-text.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";
import { readValidatedParts } from "./validated-parts.util.js";

/** How the dates of an event are written: as days of a zone, as UTC times, or as local times of a zone. */
export type IcsDateFormType = {
    kind: "day" | "utc" | "local";
    timeZone: string;
};

/**
 * Writes a date property, such as `DTSTART` or `EXDATE`.
 *
 * @returns The line, or `undefined` when a year does not have four digits.
 */
export function formatIcsDates({
    name,
    instants,
    form,
}: {
    name: string;
    instants: readonly number[];
    form: IcsDateFormType;
}): string | undefined {
    // A wall time names the first of two equal times, so the second, an hour
    // later when the clocks go back, is written in UTC.
    const isMisread =
        form.kind === "local" &&
        !instants.every((instant) =>
            isWallTimeOf({ instant, timeZone: form.timeZone }),
        );
    if (isMisread) {
        return formatIcsDates({
            name,
            instants,
            form: { ...form, kind: "utc" },
        });
    }

    const stamps: string[] = [];
    for (const instant of instants) {
        const stamp = formatIcsStamp({
            instant,
            timeZone: form.kind === "utc" ? "UTC" : form.timeZone,
        });
        if (stamp === undefined) return undefined;

        stamps.push(
            form.kind === "day"
                ? stamp.slice(0, 8)
                : form.kind === "utc"
                  ? `${stamp}Z`
                  : stamp,
        );
    }

    const parameter = {
        day: ";VALUE=DATE",
        utc: "",
        local: `;TZID=${escapeIcsParameter(form.timeZone)}`,
    }[form.kind];

    return `${name}${parameter}:${stamps.join(",")}`;
}

/** Writes an instant as `YYYYMMDDTHHMMSS` in a zone, or `undefined` when the year does not have four digits. */
export function formatIcsStamp({
    instant,
    timeZone,
}: {
    instant: number;
    timeZone: string;
}): string | undefined {
    const parts = readDateParts({ epochMilliseconds: instant, timeZone });
    if (parts.year < 0 || parts.year > 9999) return undefined;

    const time = [parts.hour, parts.minute, parts.second];

    return `${String(parts.year).padStart(4, "0")}${padTwoDigits(parts.month)}${padTwoDigits(parts.day)}T${time.map(padTwoDigits).join("")}`;
}

/** Reads `YYYYMMDD` or `YYYYMMDDTHHMMSS`, with or without `Z`, as a wall time of a zone. */
export function parseIcsStamp({
    stamp,
    timeZone,
}: {
    stamp: string;
    timeZone: string;
}): Date | undefined {
    const match =
        /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/i.exec(stamp);
    if (match === null) return undefined;

    const parts = readValidatedParts({
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
        hour: Number(match[4] ?? 0),
        minute: Number(match[5] ?? 0),
        second: Number(match[6] ?? 0),
    });
    if (parts === undefined) return undefined;

    const instant = instantFromWallTime({
        parts,
        timeZone: match[7] === undefined ? timeZone : "UTC",
        disambiguation: "compatible",
    });

    return instant === undefined ? undefined : dateFromInstant(instant);
}

/**
 * Whether the wall time of an instant is read back as that instant. It is not
 * for the second pass of an hour that the clocks repeat.
 */
export function isWallTimeOf({
    instant,
    timeZone,
}: {
    instant: number;
    timeZone: string;
}): boolean {
    return moveWallTime({ instant, from: timeZone, to: timeZone }) === instant;
}

/** The instant at which zone `to` shows the wall time zone `from` shows at `instant`. */
export function moveWallTime({
    instant,
    from,
    to,
}: {
    instant: number;
    from: string;
    to: string;
}): number {
    return instantFromWallTime({
        parts: readDateParts({ epochMilliseconds: instant, timeZone: from }),
        timeZone: to,
        disambiguation: "compatible",
    }) as number;
}
