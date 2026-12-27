import { describe, expect, it, vi } from "vitest";
import { createCell } from "./cell.util.js";

describe("createCell", () => {
    it("writes only values that differ", () => {
        const cell = createCell({ initialValue: Number.NaN });
        const listener = vi.fn();
        cell.subscribe(listener);

        cell.write(Number.NaN);
        cell.write(0);

        expect(listener).toHaveBeenCalledTimes(1);
    });
});
