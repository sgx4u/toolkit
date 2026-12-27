import { describe, expect, it, vi } from "vitest";
import { exactlyOnePass } from "./exactly-one-pass.js";

const yes = (): boolean => true;
const no = (): boolean => false;

describe("exactlyOnePass", () => {
    it("is true when only the first predicate is true", () => {
        expect(exactlyOnePass([yes, no, no])(1)).toBe(true);
    });

    it("is true when only a middle predicate is true", () => {
        expect(exactlyOnePass([no, yes, no])(1)).toBe(true);
    });

    it("is true when only the last predicate is true", () => {
        expect(exactlyOnePass([no, no, yes])(1)).toBe(true);
    });

    it("is false when no predicate is true", () => {
        expect(exactlyOnePass([no, no])(1)).toBe(false);
    });

    it("is false when two predicates are true", () => {
        expect(exactlyOnePass([yes, no, yes])(1)).toBe(false);
    });

    it("is false when three predicates are true", () => {
        expect(exactlyOnePass([yes, yes, yes])(1)).toBe(false);
    });

    it("stops at the second true predicate", () => {
        const first = vi.fn(yes);
        const second = vi.fn(yes);
        const third = vi.fn(yes);

        expect(exactlyOnePass([first, second, third])(1)).toBe(false);
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(third).not.toHaveBeenCalled();
    });

    it("runs every predicate while at most one is true", () => {
        const first = vi.fn(no);
        const second = vi.fn(yes);
        const third = vi.fn(no);

        expect(exactlyOnePass([first, second, third])(1)).toBe(true);
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(third).toHaveBeenCalledTimes(1);
    });

    it("passes the value to each predicate", () => {
        const predicate = vi.fn((value: string) => value === "a");

        exactlyOnePass([predicate])("a");

        expect(predicate).toHaveBeenCalledWith("a");
    });

    it("is always false for an empty list", () => {
        expect(exactlyOnePass<number>([])(1)).toBe(false);
    });

    it("follows a single predicate", () => {
        expect(exactlyOnePass([yes])(1)).toBe(true);
        expect(exactlyOnePass([no])(1)).toBe(false);
    });

    it("passes on an error thrown by a predicate", () => {
        const failing = (): boolean => {
            throw new Error("boom");
        };

        expect(() => exactlyOnePass([no, failing])(1)).toThrow("boom");
    });

    it("reads the list at call time", () => {
        const predicates: ((value: number) => boolean)[] = [no];
        const predicate = exactlyOnePass(predicates);

        expect(predicate(1)).toBe(false);

        predicates.push(yes);

        expect(predicate(1)).toBe(true);
    });

    it("does not change a frozen list", () => {
        const predicates = Object.freeze([yes, no]);

        expect(exactlyOnePass(predicates)(1)).toBe(true);
        expect(predicates).toEqual([yes, no]);
        expect(predicates).toHaveLength(2);
    });

    it("works with Array.prototype.filter", () => {
        const isSingleMatch = exactlyOnePass([
            (value: number) => value < 3,
            (value: number) => value > 1,
        ]);

        expect([0, 1, 2, 3, 4].filter(isSingleMatch)).toEqual([0, 1, 3, 4]);
    });
});
