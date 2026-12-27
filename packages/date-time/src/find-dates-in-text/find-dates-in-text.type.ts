import type { DateInputType } from "../types/date-input.type.js";

export type FindDatesInTextArgumentsType = {
    /** The text to scan. */
    text: string;
    /**
     * When `true`, month-day phrases without a year choose the next date.
     *
     * @defaultValue `true`
     */
    preferFuture?: boolean;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
