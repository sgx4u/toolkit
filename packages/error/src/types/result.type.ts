/** A call that worked, with what it gave. */
export type SuccessType<Value> = {
    /** Always `true` for a success. */
    ok: true;
    /** What the call gave. */
    value: Value;
};

/** A call that did not work, with why. */
export type FailureType<ErrorValue = Error> = {
    /** Always `false` for a failure. */
    ok: false;
    /** Why it did not work. */
    error: ErrorValue;
};

/** A success or a failure. Check `ok` to tell which. */
export type ResultType<Value, ErrorValue = Error> =
    SuccessType<Value> | FailureType<ErrorValue>;
