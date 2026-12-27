import type { DateInputType } from "../types/date-input.type.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";

export type GetPreviousRecurrenceOccurrenceArgumentsType = {
    /** The recurrence rule. */
    rule: RecurrenceRuleType;
    /**
     * Whether an occurrence exactly at `now` counts.
     *
     * @defaultValue `false`
     */
    includeNow?: boolean;
    /**
     * The instant to use instead of the current time.
     *
     * @defaultValue `Date.now()`, read on each call.
     */
    now?: DateInputType;
};
