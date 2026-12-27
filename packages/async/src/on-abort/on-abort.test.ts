import { describe, expect, it, vi } from "vitest";
import { onAbort } from "./on-abort.js";

describe("onAbort", () => {
    it("calls the listener once with the reason", () => {
        const controller = new AbortController();
        const listener = vi.fn();
        onAbort({ signal: controller.signal, listener });
        expect(listener).not.toHaveBeenCalled();

        controller.abort("stop");
        controller.abort("again");

        expect(listener.mock.calls).toEqual([["stop"]]);
    });

    it("calls the listener at once for a signal that has aborted", () => {
        const listener = vi.fn();
        onAbort({ signal: AbortSignal.abort("early"), listener })();

        expect(listener.mock.calls).toEqual([["early"]]);
    });

    it("stops listening when the returned function is called", () => {
        const controller = new AbortController();
        const listener = vi.fn();
        const stop = onAbort({ signal: controller.signal, listener });
        stop();
        stop();
        controller.abort();

        expect(listener).not.toHaveBeenCalled();
    });

    it("does nothing without a signal", () => {
        const listener = vi.fn();
        onAbort({ signal: undefined, listener })();

        expect(listener).not.toHaveBeenCalled();
    });
});
