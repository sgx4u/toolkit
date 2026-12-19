import { describe, expect, it, vi } from "vitest";
import { nonePass } from "./none-pass.js";

describe("nonePass", () => {
    it("is true when no predicate is true", () => {
        const isInRange = nonePass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect(isInRange(5)).toBe(true);
    });

    it("is false when one predicate is true", () => {
        const isInRange = nonePass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect(isInRange(20)).toBe(false);
        expect(isInRange(-1)).toBe(false);
    });

    it("stops at the first true predicate", () => {
        const first = vi.fn(() => false);
        const second = vi.fn(() => true);
        const third = vi.fn(() => false);

        expect(nonePass([first, second, third])(1)).toBe(false);
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(third).not.toHaveBeenCalled();
    });

    it("calls the predicates in list order with the value", () => {
        const calls: string[] = [];
        const predicate = nonePass([
            (value: string) => {
                calls.push(`a:${value}`);
                return false;
            },
            (value: string) => {
                calls.push(`b:${value}`);
                return false;
            },
        ]);

        expect(predicate("x")).toBe(true);
        expect(calls).toEqual(["a:x", "b:x"]);
    });

    it("is always true for an empty list", () => {
        const predicate = nonePass<unknown>([]);

        expect(predicate(0)).toBe(true);
        expect(predicate(undefined)).toBe(true);
    });

    it("uses the one predicate of a one-item list", () => {
        expect(nonePass([(value: number) => value > 1])(2)).toBe(false);
        expect(nonePass([(value: number) => value > 1])(1)).toBe(true);
    });

    it("passes on an error thrown by a predicate", () => {
        const predicate = nonePass([
            () => false,
            () => {
                throw new Error("boom");
            },
        ]);

        expect(() => predicate(1)).toThrow("boom");
    });

    it("does not reach a throwing predicate after a true one", () => {
        const predicate = nonePass([
            () => true,
            () => {
                throw new Error("boom");
            },
        ]);

        expect(predicate(1)).toBe(false);
    });

    it("leaves a frozen list unchanged", () => {
        const predicates = Object.freeze([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);
        const snapshot = [...predicates];

        expect(nonePass(predicates)(5)).toBe(true);
        expect(predicates).toEqual(snapshot);
    });

    it("reads the list each time the predicate is called", () => {
        const predicates: ((value: number) => boolean)[] = [];
        const predicate = nonePass(predicates);

        expect(predicate(1)).toBe(true);
        predicates.push(() => true);
        expect(predicate(1)).toBe(false);
    });

    it("works with Array.prototype.filter", () => {
        const isInRange = nonePass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect([-1, 0, 3, 10, 11, 50].filter(isInRange)).toEqual([0, 3, 10]);
    });
});
