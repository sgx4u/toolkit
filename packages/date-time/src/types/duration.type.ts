/**
 * A length of time. Every non-zero field must share one sign.
 *
 * A fractional value is allowed only on the smallest non-zero field, and
 * only when that field is a clock unit (`hours`, `minutes`, `seconds`, or
 * `milliseconds`).
 */
export type DurationType = {
    /** Calendar years. A fraction is not allowed on this field. */
    years?: number;
    /** Calendar months. A fraction is not allowed on this field. */
    months?: number;
    /** Weeks of seven days. A fraction is not allowed on this field. */
    weeks?: number;
    /** Calendar days. A fraction is not allowed on this field. */
    days?: number;
    /** Elapsed hours. */
    hours?: number;
    /** Elapsed minutes. */
    minutes?: number;
    /** Elapsed seconds. */
    seconds?: number;
    /** Elapsed milliseconds. */
    milliseconds?: number;
};
