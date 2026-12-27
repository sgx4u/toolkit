import type { AnyFunctionType } from "../types/any-function.type.js";
import type { RateLimitedRunType } from "../types/rate-limited.type.js";

/** The milliseconds of one frame at 60 frames a second. */
const frameDuration = 16;

/** The frame functions of a browser, which other runtimes may lack. */
type FrameHostType = {
    requestAnimationFrame?: (callback: () => void) => number;
    cancelAnimationFrame?: (handle: number) => void;
};

/**
 * Returns a function that runs at most once per frame of the screen.
 *
 * Use it for handlers that change what is on the screen, such as a scroll, a
 * drag or a resize: more than one change per frame is never seen. No run is
 * made at once. The next frame runs the newest call, with its arguments and its
 * `this`. A call returns the result of the last run so far, which is
 * `undefined` before the first.
 *
 * Where there is no `requestAnimationFrame`, as on a server, the run comes
 * after 16 milliseconds. A browser draws no frames for a hidden tab, so there
 * the newest call waits until the tab is shown. `cancel` drops the waiting
 * run, and `flush` makes it at once.
 *
 * @throws From `flush`, what `run` throws.
 * @example
 * const showPosition = throttleByAnimationFrame((top: number) => top);
 * showPosition(10);
 * showPosition(20);
 * showPosition.flush() // 20
 * @see {@link throttle} Runs at most once per interval of your choice.
 */
export function throttleByAnimationFrame<Run extends AnyFunctionType>(
    run: Run,
): RateLimitedRunType<Run> {
    type This = ThisParameterType<Run>;
    type Arguments = Parameters<Run>;
    type Result = ReturnType<Run>;
    const call = run as unknown as (
        this: This,
        ...arguments_: Arguments
    ) => Result;
    let cancelFrame: (() => void) | undefined;
    let waiting: { context: This; arguments_: Arguments } | undefined;
    let result: Result | undefined;

    /** Runs the waiting call. */
    function runWaiting(): void {
        cancelFrame = undefined;
        const next = waiting;
        waiting = undefined;
        if (next !== undefined) {
            result = call.apply(next.context, next.arguments_);
        }
    }

    /** Drops the frame that was asked for. */
    function stopFrame(): void {
        cancelFrame?.();
        cancelFrame = undefined;
    }

    /** Keeps this call for the next frame. */
    function throttled(
        this: This,
        ...arguments_: Arguments
    ): Result | undefined {
        waiting = { context: this, arguments_ };
        cancelFrame ??= requestFrame(runWaiting);

        return result;
    }

    return Object.assign(throttled, {
        cancel: (): void => {
            stopFrame();
            waiting = undefined;
        },
        flush: (): Result | undefined => {
            stopFrame();
            runWaiting();

            return result;
        },
        isPending: (): boolean => waiting !== undefined,
    });
}

/** Asks for a run at the next frame, and gives the function that drops it. */
function requestFrame(callback: () => void): () => void {
    // Looked up on each use, so that a server build can load this module.
    const host = globalThis as FrameHostType;
    if (host.requestAnimationFrame !== undefined) {
        const handle = host.requestAnimationFrame(callback);

        return () => host.cancelAnimationFrame?.(handle);
    }

    const timer = setTimeout(callback, frameDuration);

    return () => clearTimeout(timer);
}
