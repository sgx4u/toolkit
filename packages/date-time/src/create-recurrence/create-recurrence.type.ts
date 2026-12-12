import type { describeRecurrenceRule } from "../describe-recurrence-rule/describe-recurrence-rule.js";
import type { formatRecurrenceRule } from "../format-recurrence-rule/format-recurrence-rule.js";
import type { getNextRecurrenceOccurrence } from "../get-next-recurrence-occurrence/get-next-recurrence-occurrence.js";
import type { getPreviousRecurrenceOccurrence } from "../get-previous-recurrence-occurrence/get-previous-recurrence-occurrence.js";
import type { isValidRecurrenceRule } from "../is-valid-recurrence-rule/is-valid-recurrence-rule.js";
import type { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import type { parseRecurrenceRule } from "../parse-recurrence-rule/parse-recurrence-rule.js";
import type {
    BoundFunctionsType,
    DateTimeConfigType,
} from "../types/date-time-config.type.js";

/** Recurrence functions with one config's defaults already applied. */
export type RecurrenceInstanceType<Config extends DateTimeConfigType> = {
    describeRecurrenceRule: typeof describeRecurrenceRule;
    formatRecurrenceRule: typeof formatRecurrenceRule;
    isValidRecurrenceRule: typeof isValidRecurrenceRule;
    parseRecurrenceRule: typeof parseRecurrenceRule;
} & BoundFunctionsType<
    {
        getNextRecurrenceOccurrence: typeof getNextRecurrenceOccurrence;
        getPreviousRecurrenceOccurrence: typeof getPreviousRecurrenceOccurrence;
        listRecurrenceOccurrences: typeof listRecurrenceOccurrences;
    },
    Config
>;
