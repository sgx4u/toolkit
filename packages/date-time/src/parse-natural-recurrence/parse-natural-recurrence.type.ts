import type { DateInputType } from "../types/date-input.type.js";

export type ParseNaturalRecurrenceArgumentsType = {
    /** The English phrase. */
    text: string;
    /**
     * The instant from which the rule may produce occurrences. A date-only
     * string is midnight in `timeZone`.
     *
     * @defaultValue The current time when the phrase has a clock, otherwise
     * midnight at the start of today in `timeZone`.
     */
    start?: DateInputType;
    /**
     * The zone whose wall time the rule keeps: an IANA time zone name,
     * `"UTC"`, or a fixed offset such as `+05:30`.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
