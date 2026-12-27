import type { ReadableValueType } from "../types/observable.type.js";

/** The first value of a history and how much it remembers. */
export type CreateHistoryArgumentsType<Value> = {
    /** The value before any change. */
    initialValue: Value;
    /**
     * The number of steps `undo` can go back: a positive integer or
     * `Infinity`. The oldest step is forgotten beyond it.
     *
     * @defaultValue `100`
     */
    maximumSize?: number;
    /**
     * Reports whether two values are the same, so that no step is added.
     *
     * @defaultValue `Object.is`
     */
    isEqual?: (value: Value, nextValue: Value) => boolean;
    /**
     * Gets what a listener throws or rejects with. Without it, a thrown error
     * is thrown again by the call that made the change, and a rejected promise
     * stays unhandled.
     */
    onError?: (error: unknown) => void;
};

/** A watched value that can go back and forward through its changes. */
export type HistoryType<Value> = ReadableValueType<Value> & {
    /** Changes the value and adds a step. */
    set: (value: Value) => void;
    /** Changes the value to what `getNext` makes of the current one. */
    update: (getNext: (value: Value) => Value) => void;
    /** Goes back one step, if there is one. */
    undo: () => void;
    /** Takes back one `undo`, if there is one. */
    redo: () => void;
    /** Reports whether there is a step to go back to. */
    canUndo: () => boolean;
    /** Reports whether there is an undone step to go forward to. */
    canRedo: () => boolean;
    /**
     * Forgets every step and keeps the value. Listeners are not told. Inside
     * `group`, only what changes after it becomes the group's step.
     */
    clear: () => void;
    /**
     * Makes every change inside `run` one step, reported to listeners once.
     * `undo` and `redo` cannot be called inside it.
     */
    group: (run: () => void) => void;
};
