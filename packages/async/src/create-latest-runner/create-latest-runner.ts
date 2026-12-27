import { runUntilAbort } from "../utils/abort.util.js";
import { abortError } from "../utils/error.util.js";
import type {
    CreateLatestRunnerArgumentsType,
    LatestRunnerType,
} from "./create-latest-runner.type.js";

/**
 * Returns a runner whose newest call calls off the one before it.
 *
 * Use it for a search that runs while the user types, or for tabs that load on
 * a click: an answer that comes late can no longer replace a newer one. The
 * older call rejects at once with an `AbortError`, also when its work ignores
 * the signal; {@link isAbortError} tells that from a failure.
 *
 * @throws As a rejection of a call, an `AbortError` `DOMException` when a newer call or `cancel` ended it, or the error of `run`.
 * @example
 * const search = createLatestRunner({
 *     run: async (text: string, signal) =>
 *         (await fetch(`/search?q=${encodeURIComponent(text)}`, { signal })).json(),
 * });
 * void search.run("a").catch(() => {}); // called off by the next call
 * await search.run("ab");
 * @see {@link createMutex} Runs every call, one after another.
 */
export function createLatestRunner<Input, Value>({
    run,
}: CreateLatestRunnerArgumentsType<Input, Value>): LatestRunnerType<
    Input,
    Value
> {
    let controller = new AbortController();

    return {
        cancel: () => {
            controller.abort(abortError("The call was cancelled."));
        },
        run: (input) => {
            controller.abort(abortError("A newer call replaced this one."));
            controller = new AbortController();

            const { signal } = controller;

            return runUntilAbort(() => run(input, signal), signal);
        },
    };
}
