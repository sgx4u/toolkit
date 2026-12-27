import { iso } from "zod/mini";
import type { ZodMiniISOTime } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsIsoTimeArgumentsType } from "./is-iso-time.type.js";

const schemas = new Map<string, ZodMiniISOTime>();

/**
 * Reports whether text is an ISO 8601 time of day, by the rules of Zod's
 * `iso.time`.
 *
 * The call takes the text itself or one arguments object. The answer is
 * the one `z.iso.time()` gives, or `z.iso.time({ precision })` when
 * `precision` is passed, so it agrees with a Zod schema in the same
 * application. By default the form is `HH:MM`, with optional seconds and
 * a fraction of any length. No `Z` and no offset are allowed. Hour 24,
 * a leap second, a one-digit hour and empty text give `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isIsoTime("03:15") // true
 * isIsoTime("03:15:00.999") // true
 * isIsoTime({ text: "03:15", precision: 0 }) // false
 * isIsoTime("03:15:00Z") // false
 * @see {@link isIsoDate} Checks an ISO 8601 calendar date.
 * @see {@link isIsoDateTime} Checks an ISO 8601 date and time.
 */
export function isIsoTime(input: string | IsIsoTimeArgumentsType): boolean {
    const { text, precision } =
        readTextArguments<IsIsoTimeArgumentsType>(input);
    const schema = readSchema(precision);

    return schema.safeParse(text).success;
}

/** The schema for `precision`, built once. */
function readSchema(precision: number | undefined): ZodMiniISOTime {
    const key = precision === undefined ? "" : String(precision);
    const known = schemas.get(key);
    if (known !== undefined) return known;

    const schema =
        precision === undefined ? iso.time() : iso.time({ precision });
    schemas.set(key, schema);

    return schema;
}
