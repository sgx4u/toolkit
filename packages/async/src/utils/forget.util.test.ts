import { describe, expect, it, vi } from "vitest";
import { forgetOnReject } from "./forget.util.js";

describe("forgetOnReject", () => {
    it("gives a value that is no promise as it is", () => {
        const value = { a: 1 };

        expect(forgetOnReject(value, () => undefined)).toBe(value);
    });

    it("forgets a rejected promise of another realm", async () => {
        const forget = vi.fn();
        // Its prototype is not the `Promise.prototype` of this realm.
        const other = Object.setPrototypeOf(Promise.reject(new Error("down")), {
            [Symbol.toStringTag]: "Promise",
            then: Promise.prototype.then,
        }) as Promise<never>;

        await expect(forgetOnReject(other, forget)).rejects.toThrow("down");
        expect(forget).toHaveBeenCalledOnce();
    });

    it("forgets a rejection only", async () => {
        const forget = vi.fn();

        await expect(forgetOnReject(Promise.resolve(1), forget)).resolves.toBe(
            1,
        );
        expect(forget).not.toHaveBeenCalled();
        await expect(
            forgetOnReject(Promise.reject(new Error("x")), forget),
        ).rejects.toThrow("x");
        expect(forget).toHaveBeenCalledOnce();
    });
});
