import { createCell } from "../utils/cell.util.js";
import { registerSource, runBatch } from "../utils/channel.util.js";
import { assertLimit } from "../utils/limit.util.js";
import type {
    CreateHistoryArgumentsType,
    HistoryType,
} from "./create-history.type.js";

/**
 * Creates a watched value with undo and redo.
 *
 * Each change is one step. A change after an `undo` drops the steps that
 * `redo` would have taken, and an equal value adds no step. The values
 * themselves are kept, not copies, so give a new object for each change.
 * `group` also keeps what it changed before an error, as one step. An async
 * `run` of `group` is only covered up to its first `await`; later changes are
 * separate steps. Listeners behave as those of `createObservableValue`;
 * `canUndo` and `canRedo` are already up to date when they run.
 *
 * @throws A `RangeError` when `maximumSize` is not a positive integer or
 * `Infinity`.
 * @throws An `Error` from `undo` or `redo` inside `group`.
 * @throws What a listener threw, from the call that made the change, when
 * there is no `onError`; several errors come as one `AggregateError`.
 * @throws An `Error` when listeners change the value 10,000 times in a row.
 * @example
 * const title = createHistory({ initialValue: "Draft" });
 * title.set("Plan");
 * title.undo();
 * title.get(); // "Draft"
 * title.redo();
 * title.get(); // "Plan"
 * @see {@link createObservableValue} A value without steps.
 */
export function createHistory<Value>({
    initialValue,
    maximumSize = 100,
    isEqual = Object.is,
    onError,
}: CreateHistoryArgumentsType<Value>): HistoryType<Value> {
    assertLimit({
        functionName: "createHistory",
        argument: "maximumSize",
        value: maximumSize,
    });
    const cell = createCell({ initialValue, isEqual, onError });
    const past: Value[] = [];
    const future: Value[] = [];
    let groupDepth = 0;
    // The value the step of the running group goes back to.
    let groupStart = initialValue;

    const history: HistoryType<Value> = {
        get: cell.get,
        subscribe: cell.subscribe,
        waitFor: cell.waitFor,
        set,
        update: (getNext) => set(getNext(cell.get())),
        undo: () => move(past, future),
        redo: () => move(future, past),
        canUndo: () => past.length > 0,
        canRedo: () => future.length > 0,
        clear: () => {
            past.length = 0;
            future.length = 0;
            groupStart = cell.get();
        },
        group: (run) => {
            runBatch(() => {
                if (groupDepth === 0) groupStart = cell.get();
                groupDepth += 1;
                try {
                    run();
                } finally {
                    groupDepth -= 1;
                    if (groupDepth === 0 && !isEqual(groupStart, cell.get())) {
                        addStep(groupStart);
                    }
                }
            });
        },
    };
    registerSource(history, cell.channel);

    return history;

    /** Changes the value, adding a step unless a group will. */
    function set(value: Value): void {
        const current = cell.get();
        if (isEqual(current, value)) return;
        if (groupDepth === 0) addStep(current);
        cell.write(value);
    }

    /** Remembers `value` as the step to go back to. */
    function addStep(value: Value): void {
        past.push(value);
        if (past.length > maximumSize) past.shift();
        future.length = 0;
    }

    /** Takes the last value of `from`, keeping the current one in `to`. */
    function move(from: Value[], to: Value[]): void {
        if (groupDepth > 0) {
            throw new Error(
                "createHistory: undo and redo cannot be called inside group",
            );
        }
        if (from.length === 0) return;
        to.push(cell.get());
        cell.write(from.pop() as Value);
    }
}
