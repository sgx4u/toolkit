import { describe, expect, expectTypeOf, it, vi } from "vitest";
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
        const predicate = anyPass([]);

        expectTypeOf(predicate).toEqualTypeOf<(value: unknown) => boolean>();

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

    it("is a type guard for one of the types when every predicate is a type guard", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isNumber = (value: unknown): value is number =>
            typeof value === "number";

        const found: (number | string)[] = [1, "a", null].filter(
            anyPass([isNumber, isText]),
        );

        expect(found).toEqual([1, "a"]);
    });

    it("stays a plain predicate for a list whose length is not known", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const more: (typeof isText)[] = [];

        expectTypeOf(anyPass([isText, ...more])).toEqualTypeOf<
            (value: unknown) => boolean
        >();
    });

    it("stays a plain predicate when one predicate is not a type guard", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isTextOrZero = anyPass([
            isText,
            (value: unknown) => String(value) === "0",
        ]);

        expectTypeOf(isTextOrZero).toEqualTypeOf<(value: unknown) => boolean>();
        expect(["a", 0, 1].filter(isTextOrZero)).toEqual(["a", 0]);
    });

    it("types the value for guards that take any value or are generic", () => {
        type UserType = { name: string };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the case to test
        const isUser = (value: any): value is UserType =>
            typeof value?.name === "string";
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isDefined = <Value>(
            value: Value | null | undefined,
        ): value is Value => value !== null && value !== undefined;
        const items: (UserType | string | number | null)[] = [
            { name: "Ada" },
            "a",
            1,
            null,
        ];

        const users = items.filter(anyPass([isUser]));
        const texts = items.filter(anyPass([isUser, isText]));
        const check = anyPass([isDefined]);

        expectTypeOf(users).toEqualTypeOf<UserType[]>();
        expectTypeOf(texts).toEqualTypeOf<(UserType | string)[]>();
        expectTypeOf(check).toEqualTypeOf<(value: unknown) => boolean>();
        expect(users).toEqual([{ name: "Ada" }]);
        expect(texts).toEqual([{ name: "Ada" }, "a"]);
    });

    it("checks a predicate without annotations next to a type guard", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isListed = anyPass([
            isText,
            (value) => {
                expectTypeOf(value).toBeUnknown();

                return String(value).length === 1;
            },
        ]);

        expectTypeOf(isListed).toEqualTypeOf<(value: unknown) => boolean>();
        expect(isListed("a")).toBe(true);
    });

    it("stays a plain predicate with a guard that extracts from its input", () => {
        const isText = <Value>(value: Value): value is Extract<Value, string> =>
            typeof value === "string";
        const isListed = anyPass([isText]);

        expectTypeOf(isListed).toEqualTypeOf<(value: unknown) => boolean>();
        expect(["a", 1].filter(isListed)).toEqual(["a"]);
    });

    it("narrows when the guards take a specific type and the result is stored", () => {
        type CircleType = { kind: "circle"; radius: number };
        type SquareType = { kind: "square"; side: number };
        type ShapeType = CircleType | SquareType | { kind: "line" };
        const isCircle = (shape: ShapeType): shape is CircleType =>
            shape.kind === "circle";
        const isSquare = (shape: ShapeType): shape is SquareType =>
            shape.kind === "square";
        const shapes: ShapeType[] = [
            { kind: "circle", radius: 1 },
            { kind: "line" },
        ];
        const hasArea = anyPass([isCircle, isSquare]);
        const found = shapes.filter(hasArea);

        expectTypeOf(found).toEqualTypeOf<(CircleType | SquareType)[]>();
        expect(found).toEqual([{ kind: "circle", radius: 1 }]);
    });

    it("reads a choice between two guards as one guard for both types", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isNumber = (value: unknown): value is number =>
            typeof value === "number";
        const wantsText = [1, 2].length > 1;
        const check = anyPass([wantsText ? isText : isNumber]);

        expectTypeOf(check).toEqualTypeOf<
            (value: unknown) => value is string | number
        >();
        expect(check("a")).toBe(true);
        expect(check(1)).toBe(false);
    });
});
