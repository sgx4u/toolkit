import type { SharedCallType } from "../types/shared-call.type.js";
import { createInFlight } from "../utils/in-flight.util.js";
import type { ShareInFlightArgumentsType } from "./share-in-flight.type.js";

/**
 * Returns a form of an async function in which calls with the same key that
 * arrive while one is running share its promise, so the work runs once.
 *
 * Nothing is kept after it settles: the next call runs the function again. Every
 * caller gets the same result object, or the same error. Use `delete` when a
 * running call would answer with data that has changed since it started.
 *
 * @throws As a rejection of a call, the error of `run`.
 * @example
 * const getSettings = shareInFlight({
 *     run: async (team: string) => ({ team, theme: "dark" }),
 * });
 * const [first, second] = await Promise.all([getSettings("a"), getSettings("a")]);
 * first === second // true
 * @see {@link memoizeAsync} Also keeps the result.
 */
export function shareInFlight<Input = void, Result = unknown>({
    run,
    getKey = (input) => input,
}: ShareInFlightArgumentsType<Input, Result>): SharedCallType<Input, Result> {
    const calls = createInFlight<Result>();

    /** Joins the running call of the key, or starts one. */
    async function call(input: Input): Promise<Result> {
        return calls.run({ key: getKey(input), load: () => run(input) });
    }

    return Object.assign(call, {
        delete: (input: Input): boolean => calls.delete(getKey(input)),
        clear: (): void => calls.clear(),
    });
}
