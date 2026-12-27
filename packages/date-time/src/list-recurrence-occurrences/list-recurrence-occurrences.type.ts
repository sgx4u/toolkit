import type { DateInputType } from "../types/date-input.type.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";

export type ListRecurrenceOccurrencesArgumentsType = {
    /** The recurrence rule. It must follow RFC 5545. */
    rule: RecurrenceRuleType;
    /**
     * The inclusive start of the half-open search window. A date-only
     * string is midnight in the rule's zone.
     */
    start: DateInputType;
    /**
     * The exclusive end of the half-open search window. A date-only string
     * is midnight in the rule's zone.
     */
    end: DateInputType;
    /**
     * The most occurrences that may be returned, from 1 through 10,000,000.
     * More than this in the window gives `undefined`.
     *
     * @defaultValue `1000`
     */
    limit?: number;
};
