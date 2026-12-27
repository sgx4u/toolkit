/**
 * Whether `value` is a `Date`, including a `Date` from another realm.
 *
 * `Date.prototype.getTime` throws unless its receiver has a real time value,
 * so a `Symbol.toStringTag` of `"Date"` cannot fake it, and it works across
 * realms where `instanceof Date` does not. An Invalid Date is included;
 * callers that need a real instant check the time value separately.
 */
export function isDateValue(value: unknown): value is Date {
    // A primitive is never a Date, and the check below costs a throw.
    if (typeof value !== "object" || value === null) return false;

    try {
        Date.prototype.getTime.call(value);

        return true;
    } catch {
        return false;
    }
}
