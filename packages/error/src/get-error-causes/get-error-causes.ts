import { readProperty } from "../utils/value.util.js";

/** The longest chain that is followed. */
const maxCauses = 100;

/**
 * Lists an error and its chain of causes, the outer error first.
 *
 * Each item is the `cause` of the one before it, as it is, so an item need not
 * be an `Error`. The list ends where there is no cause, at a cause that is
 * listed already, and after 100 items. `undefined` and `null` give an empty
 * list.
 *
 * @example
 * const root = new Error("Connection reset");
 * getErrorCauses(new Error("Could not save", { cause: root })).map(String)
 * // ["Error: Could not save", "Error: Connection reset"]
 *
 * @see {@link findCause}
 * @see {@link formatError}
 */
export function getErrorCauses(error: unknown): unknown[] {
    const causes = new Set<unknown>();
    let current = error;
    while (
        current !== undefined &&
        current !== null &&
        !causes.has(current) &&
        causes.size < maxCauses
    ) {
        causes.add(current);
        current = readProperty(current, "cause");
    }

    return [...causes];
}
