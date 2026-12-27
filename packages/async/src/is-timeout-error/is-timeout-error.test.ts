import { afterEach, describe, expect, it, vi } from "vitest";
import { isTimeoutError } from "./is-timeout-error.js";
import { withTimeout } from "../with-timeout/with-timeout.js";

afterEach(() => vi.useRealTimers());

describe("isTimeoutError", () => {
    it("is true for the error of withTimeout", async () => {
        vi.useFakeTimers();
        const failure = withTimeout({
            run: () => new Promise(() => undefined),
            timeout: 1,
        }).catch((reason: unknown) => reason);

        await vi.advanceTimersByTimeAsync(1);
        expect(isTimeoutError(await failure)).toBe(true);
    });

    it.each([new Error("failed"), AbortSignal.abort().reason, null, 5])(
        "is false for %s",
        (error) => {
            expect(isTimeoutError(error)).toBe(false);
        },
    );
});
