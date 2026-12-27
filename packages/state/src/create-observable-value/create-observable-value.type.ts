import type { ReadableValueType } from "../types/observable.type.js";

/** The first value of an observable value, and how it compares values. */
export type CreateObservableValueArgumentsType<Value> = {
    /** The value `get` returns until a change. */
    initialValue: Value;
    /**
     * Reports whether two values are the same, so that no change is reported.
     *
     * @defaultValue `Object.is`
     */
    isEqual?: (value: Value, nextValue: Value) => boolean;
    /**
     * Gets what a listener throws or rejects with. Without it, a thrown error
     * is thrown again by the call that made the change, after every listener
     * ran, and a rejected promise stays unhandled.
     */
    onError?: (error: unknown) => void;
};

/** A value that tells its listeners when it changes. */
export type ObservableValueType<Value> = ReadableValueType<Value> & {
    /** Changes the value. An equal value changes nothing. */
    set: (value: Value) => void;
    /** Changes the value to what `getNext` makes of the current one. */
    update: (getNext: (value: Value) => Value) => void;
};
