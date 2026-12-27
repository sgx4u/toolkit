import { describe, expect, expectTypeOf, it, vi } from "vitest";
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
        const predicate = allPass([]);

        expectTypeOf(predicate).toEqualTypeOf<(value: unknown) => boolean>();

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

    it("is a type guard for all types when every predicate is a type guard", () => {
        const hasName = (value: object): value is { name: string } =>
            "name" in value;
        const hasAge = (value: object): value is { age: number } =>
            "age" in value;
        const people: object[] = [{ name: "Ada", age: 36 }, { name: "Bo" }];

        const found: { name: string; age: number }[] = people.filter(
            allPass([hasName, hasAge]),
        );

        expect(found).toEqual([{ name: "Ada", age: 36 }]);
    });

    it("stays a plain predicate for a list whose length is not known", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const more: (typeof isText)[] = [];

        expectTypeOf(allPass([isText, ...more])).toEqualTypeOf<
            (value: unknown) => boolean
        >();
    });

    it("stays a plain predicate when one predicate is not a type guard", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isShortText = allPass([
            isText,
            (value: unknown) => String(value).length < 3,
        ]);

        expectTypeOf(isShortText).toEqualTypeOf<(value: unknown) => boolean>();
        expect(["ab", "abc", 1].filter(isShortText)).toEqual(["ab"]);
    });

    it("types a predicate without annotations from where it is used", () => {
        const isSmallPositive: (value: number) => boolean = allPass([
            (value) => value > 0,
            (value) => value < 10,
        ]);

        expect(isSmallPositive(5)).toBe(true);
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

        const users = items.filter(allPass([isUser]));
        const check = allPass([isDefined]);
        const checkText = allPass([isText, isDefined]);

        expectTypeOf(users).toEqualTypeOf<UserType[]>();
        expectTypeOf(check).toEqualTypeOf<(value: unknown) => boolean>();
        expectTypeOf(checkText).toEqualTypeOf<(value: unknown) => boolean>();
        expect(users).toEqual([{ name: "Ada" }]);
    });

    it("checks a predicate without annotations next to a type guard", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isListed = allPass([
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
        const isListed = allPass([isText]);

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
        const isRound = allPass([
            isCircle,
            (shape: ShapeType): shape is CircleType =>
                shape.kind === "circle" && !isSquare(shape),
        ]);
        const found = shapes.filter(isRound);

        expectTypeOf(found).toEqualTypeOf<CircleType[]>();
        expect(found).toEqual([{ kind: "circle", radius: 1 }]);
    });

    it("reads a choice between two guards as one guard for both types", () => {
        const isText = (value: unknown): value is string =>
            typeof value === "string";
        const isNumber = (value: unknown): value is number =>
            typeof value === "number";
        const wantsText = [1, 2].length > 1;
        const check = allPass([wantsText ? isText : isNumber]);

        expectTypeOf(check).toEqualTypeOf<
            (value: unknown) => value is string | number
        >();
        expect(check("a")).toBe(true);
        expect(check(1)).toBe(false);
    });
});
