import type { AnyFunctionType } from "../types/any-function.type.js";

export type MemoizeLatestArgumentsType<Run extends AnyFunctionType> = {
    /** The function whose last result is kept. */
    run: Run;
    /**
     * Says whether an argument is the same as the one in the same place in the
     * last call.
     *
     * @defaultValue `Object.is`
     */
    isEqual?: (
        previous: Parameters<Run>[number],
        next: Parameters<Run>[number],
    ) => boolean;
};
