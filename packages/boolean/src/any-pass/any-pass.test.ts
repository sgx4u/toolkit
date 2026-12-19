import { describe, expect, it, vi } from "vitest";
import { anyPass } from "./any-pass.js";

describe("anyPass", () => {
    it("is true when one predicate is true", () => {
        const isOutOfRange = anyPass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect(isOutOfRange(20)).toBe(true);
        expect(isOutOfRange(-1)).toBe(true);
    });

    it("is false when no predicate is true", () => {
        const isOutOfRange = anyPass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect(isOutOfRange(5)).toBe(false);
    });

    it("stops at the first true predicate", () => {
        const first = vi.fn(() => false);
        const second = vi.fn(() => true);
        const third = vi.fn(() => false);

        expect(anyPass([first, second, third])(1)).toBe(true);
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(third).not.toHaveBeenCalled();
    });

    it("calls the predicates in list order with the value", () => {
        const calls: string[] = [];
        const predicate = anyPass([
            (value: string) => {
                calls.push(`a:${value}`);
                return false;
            },
            (value: string) => {
                calls.push(`b:${value}`);
                return false;
            },
        ]);

        expect(predicate("x")).toBe(false);
        expect(calls).toEqual(["a:x", "b:x"]);
    });

    it("is always false for an empty list", () => {
        const predicate = anyPass<unknown>([]);

        expect(predicate(0)).toBe(false);
        expect(predicate(undefined)).toBe(false);
    });

    it("uses the one predicate of a one-item list", () => {
        expect(anyPass([(value: number) => value > 1])(2)).toBe(true);
        expect(anyPass([(value: number) => value > 1])(1)).toBe(false);
    });

    it("passes on an error thrown by a predicate", () => {
        const predicate = anyPass([
            () => false,
            () => {
                throw new Error("boom");
            },
        ]);

        expect(() => predicate(1)).toThrow("boom");
    });

    it("does not call predicates after one throws", () => {
        const later = vi.fn(() => true);
        const predicate = anyPass([
            () => {
                throw new Error("boom");
            },
            later,
        ]);

        expect(() => predicate(1)).toThrow("boom");
        expect(later).not.toHaveBeenCalled();
    });

    it("does not reach a throwing predicate after a true one", () => {
        const predicate = anyPass([
            () => true,
            () => {
                throw new Error("boom");
            },
        ]);

        expect(predicate(1)).toBe(true);
    });

    it("leaves a frozen list unchanged", () => {
        const predicates = Object.freeze([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);
        const snapshot = [...predicates];

        expect(anyPass(predicates)(20)).toBe(true);
        expect(predicates).toEqual(snapshot);
    });

    it("reads the list each time the predicate is called", () => {
        const predicates: ((value: number) => boolean)[] = [];
        const predicate = anyPass(predicates);

        expect(predicate(1)).toBe(false);
        predicates.push(() => true);
        expect(predicate(1)).toBe(true);
    });

    it("works with Array.prototype.filter", () => {
        const isOutOfRange = anyPass([
            (value: number) => value < 0,
            (value: number) => value > 10,
        ]);

        expect([-1, 0, 3, 10, 11, 50].filter(isOutOfRange)).toEqual([
            -1, 11, 50,
        ]);
    });
});
