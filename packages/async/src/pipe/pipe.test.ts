import { describe, expect, expectTypeOf, it } from "vitest";
import { pipe } from "./pipe.js";

describe("pipe", () => {
    it("runs the steps from the first to the last, with their types", () => {
        const words = pipe(
            "  Ada Lovelace ",
            (name) => name.trim(),
            (name) => name.split(" "),
            (parts) => parts.length,
        );

        expectTypeOf(words).toEqualTypeOf<number>();
        expect(words).toBe(2);
    });

    it("gives the value back with no step", () => {
        const value = { a: 1 };

        expect(pipe(value)).toBe(value);
    });

    it("takes any number of steps of one type", () => {
        const add = (value: number): number => value + 1;

        expect(pipe(0, ...Array.from({ length: 20 }, () => add))).toBe(20);
    });

    it("passes a promise on as it is", () => {
        const promise = Promise.resolve(1);

        expect(pipe(promise, (value) => value)).toBe(promise);
    });

    it("throws the error of a step", () => {
        expect(() =>
            pipe(1, () => {
                throw new Error("step");
            }),
        ).toThrow("step");
    });
});
