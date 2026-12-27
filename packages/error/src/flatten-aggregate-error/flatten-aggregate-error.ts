import { isErrorValue, readProperty } from "../utils/value.util.js";

/**
 * Lists every error inside an `AggregateError`, also inside the ones nested in
 * it, such as after `Promise.any` rejects.
 *
 * An error is an aggregate when it has a list of `errors`. The aggregates
 * themselves are left out, and each is opened once. The order is the order of
 * the lists. A value that is not an aggregate is the only item.
 *
 * @example
 * const inner = new AggregateError([new Error("b"), new Error("c")]);
 * const outer = new AggregateError([new Error("a"), inner]);
 * flattenAggregateError(outer).map(String)
 * // ["Error: a", "Error: b", "Error: c"]
 *
 * @see {@link getErrorCauses}
 */
export function flattenAggregateError(error: unknown): unknown[] {
    const found: unknown[] = [];
    const opened = new Set<unknown>();
    // A stack of its own, so that deep nesting cannot overflow the call stack.
    const waiting: unknown[] = [error];
    while (waiting.length > 0) {
        const next = waiting.pop();
        const errors = isErrorValue(next)
            ? readProperty(next, "errors")
            : undefined;
        if (!Array.isArray(errors)) {
            found.push(next);
            continue;
        }
        if (opened.has(next)) continue;
        opened.add(next);
        for (let index = errors.length - 1; index >= 0; index -= 1) {
            waiting.push(errors[index]);
        }
    }

    return found;
}
