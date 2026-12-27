import { iso } from "zod/mini";
import type { ZodMiniISODateTime } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsIsoDateTimeArgumentsType } from "./is-iso-date-time.type.js";

const schemas = new Map<string, ZodMiniISODateTime>();

/**
 * Reports whether text is an ISO 8601 date and time, by the rules of Zod's
 * `iso.datetime`.
 *
 * The call takes the text itself or one arguments object. The answer is
 * the one `z.iso.datetime()` gives, with `offset`, `local` and
 * `precision` passed through, so it agrees with a Zod schema in the same
 * application. By default the text needs a `T`, seconds, and a trailing
 * `Z`; an offset such as `+02:00` and a local time without a zone give
 * `false`. `offset: true` allows `+02:00` and still requires the colon
 * form. `local: true` allows a time with no zone. A space instead of
 * `T`, a lowercase `z` and empty text give `false`. Nothing throws and
 * no input is mutated.
 *
 * @example
 * isIsoDateTime("2020-01-01T06:15:00Z") // true
 * isIsoDateTime({
 *     text: "2020-01-01T06:15:00+02:00",
 *     offset: true,
 * }) // true
 * isIsoDateTime({ text: "2020-01-01T06:15:00", local: true }) // true
 * isIsoDateTime("2020-01-01T06:15:00") // false
 * @see {@link isIsoDate} Checks an ISO 8601 calendar date.
 * @see {@link isIsoTime} Checks an ISO 8601 time of day.
 * @see {@link isIsoDuration} Checks an ISO 8601 duration.
 */
export function isIsoDateTime(
    input: string | IsIsoDateTimeArgumentsType,
): boolean {
    const {
        text,
        offset = false,
        local = false,
        precision,
    } = readTextArguments<IsIsoDateTimeArgumentsType>(input);
    const schema = readSchema(offset, local, precision);

    return schema.safeParse(text).success;
}

/** The schema for one combination of options, built once. */
function readSchema(
    offset: boolean,
    local: boolean,
    precision: number | undefined,
): ZodMiniISODateTime {
    const key = `${String(offset)}:${String(local)}:${precision === undefined ? "" : String(precision)}`;
    const known = schemas.get(key);
    if (known !== undefined) return known;

    const schema = iso.datetime({
        offset,
        local,
        ...(precision === undefined ? {} : { precision }),
    });
    schemas.set(key, schema);

    return schema;
}
