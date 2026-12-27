import { describe, expect, it, vi } from "vitest";
import { waitForValue } from "./wait-for.util.js";

describe("waitForValue", () => {
    it("stops listening when the current value passes", async () => {
        const unsubscribe = vi.fn();

        await expect(
            waitForValue({
                read: () => 1,
                subscribe: () => unsubscribe,
                predicate: () => true,
                signal: undefined,
            }),
        ).resolves.toBe(1);
        expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
});
