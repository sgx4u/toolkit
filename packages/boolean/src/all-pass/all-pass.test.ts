import { describe, expect, it, vi } from "vitest";
import { allPass } from "./all-pass.js";

describe("allPass", () => {
    it("is true when every predicate is true", () => {
        const isSmallPositive = allPass([
            (value: number) => value > 0,
            (value: number) => value < 10,
        ]);

        expect(isSmallPositive(5)).toBe(true);
    });

    it("is false when one predicate is false", () => {
        const isSmallPositive = allPass([
            (value: number) => value > 0,
            (value: number) => value < 10,
        ]);

        expect(isSmallPositive(20)).toBe(false);
        expect(isSmallPositive(-1)).toBe(false);
    });

    it("stops at the first false predicate", () => {
        const first = vi.fn(() => true);
        const second = vi.fn(() => false);
        const third = vi.fn(() => true);

        expect(allPass([first, second, third])(1)).toBe(false);
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(third).not.toHaveBeenCalled();
    });

    it("calls the predicates in list order with the value", () => {
        const calls: string[] = [];
        const predicate = allPass([
            (value: string) => {
                calls.push(`a:${value}`);
                return true;
            },
            (value: string) => {
                calls.push(`b:${value}`);
                return true;
            },
        ]);

        expect(predicate("x")).toBe(true);
        expect(calls).toEqual(["a:x", "b:x"]);
    });

    it("is always true for an empty list", () => {
        const predicate = allPass<unknown>([]);

        expect(predicate(0)).toBe(true);
        expect(predicate(undefined)).toBe(true);
    });

    it("uses the one predicate of a one-item list", () => {
        expect(allPass([(value: number) => value > 1])(2)).toBe(true);
        expect(allPass([(value: number) => value > 1])(1)).toBe(false);
    });

    it("passes on an error thrown by a predicate", () => {
        const predicate = allPass([
            () => true,
            () => {
                throw new Error("boom");
            },
        ]);

        expect(() => predicate(1)).toThrow("boom");
    });

    it("does not call predicates after one throws", () => {
        const later = vi.fn(() => true);
        const predicate = allPass([
            () => {
                throw new Error("boom");
            },
            later,
        ]);

        expect(() => predicate(1)).toThrow("boom");
        expect(later).not.toHaveBeenCalled();
    });

    it("leaves a frozen list unchanged", () => {
        const predicates = Object.freeze([
            (value: number) => value > 0,
            (value: number) => value < 10,
        ]);
        const snapshot = [...predicates];

        expect(allPass(predicates)(5)).toBe(true);
        expect(predicates).toEqual(snapshot);
    });

    it("reads the list each time the predicate is called", () => {
        const predicates: ((value: number) => boolean)[] = [];
        const predicate = allPass(predicates);

        expect(predicate(1)).toBe(true);
        predicates.push(() => false);
        expect(predicate(1)).toBe(false);
    });

    it("works with Array.prototype.filter", () => {
        const isSmallPositive = allPass([
            (value: number) => value > 0,
            (value: number) => value < 10,
        ]);

        expect([-1, 0, 3, 9, 10, 50].filter(isSmallPositive)).toEqual([3, 9]);
    });
});
