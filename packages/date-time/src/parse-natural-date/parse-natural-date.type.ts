import type { DateInputType } from "../types/date-input.type.js";

export type ParseNaturalDateArgumentsType = {
    /** The English phrase. */
    text: string;
    /**
     * A month and day with no year resolve to the next occurrence. When
     * false, they resolve to the most recent one.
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
