import { describe, expect, expectTypeOf, it } from "vitest";
import { drop } from "../drop/drop.js";
import { take } from "./take.js";
import type { TakeArgumentsType } from "./take.type.js";
import fc from "fast-check";

/** A function whose `name` is empty, so error text says `a function`. */
function createAnonymousFunction(): () => undefined {
    return function () {
        return undefined;
    };
}

function createTaggedObject(tag: string): object {
    const value = Object.create(Object.create(null)) as {
        [Symbol.toStringTag]?: string;
    };
    value[Symbol.toStringTag] = tag;
    return value;
}

function createFunctionWithThrowingName(): object {
    return new Proxy(
        function parse() {
            return undefined;
        },
        {
            get(target, property, receiver) {
                if (property === "name") {
                    throw new Error("no");
                }

                return Reflect.get(target, property, receiver);
            },
        },
    );
}

function createArrayWithThrowingLength(): unknown[] {
    return new Proxy([1, 2, 3], {
        get(target, property, receiver) {
            if (property === "length") {
                throw new Error("no");
            }

            return Reflect.get(target, property, receiver);
        },
    });
}

function createObjectWithThrowingTag(): object {
    const value = Object.create(Object.create(null));
    Object.defineProperty(value, Symbol.toStringTag, {
        get() {
            throw new Error("no");
        },
    });
    return value;
}

function* oneNumber(): Generator<number> {
    yield 1;
}

describe("take", () => {
    it("returns the first count items", () => {
        const input = Object.freeze([1, 2, 3, 4]);
        const takeArguments: TakeArgumentsType<number> = {
            array: input,
            count: 2,
        };
        const result = take(takeArguments);

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(input);
        expect(take({ array: [1], count: 1 })).toEqual([1]);
        expect(take({ array: [], count: 2 })).toEqual([]);
        expect(take({ array: [1, 2], count: 0 })).toEqual([]);
        expect(take({ array: [1, 2], count: 10 })).toEqual([1, 2]);
        expect(take({ array: [1, 2], count: 10 })).not.toBe(
            takeArguments.array,
        );
        expect(input).toEqual([1, 2, 3, 4]);
    });

    it("copies a hole as undefined", () => {
        const sparse: number[] = [];
        sparse[0] = 1;
        sparse[2] = 3;
        expect(take({ array: sparse, count: 3 })).toEqual([1, undefined, 3]);
    });

    it("returns undefined for a non-object or a non-array", () => {
        expect(take(null)).toBeUndefined();
        expect(take("text")).toBeUndefined();
        expect(take({ array: "text", count: 1 })).toBeUndefined();
    });

    it("throws when count is missing or unusable", () => {
        expect(() => take({})).toThrow(TypeError);
        expect(() => take(new Uint8Array([1]))).toThrow(TypeError);
        expect(() => take(new Set([1]))).toThrow(TypeError);
        expect(() => take(oneNumber())).toThrow(TypeError);
        expect(() => take({ array: [1], count: -1 })).toThrow(
            'take: expected "count" to be a finite integer greater than or equal to 0, but received -1.',
        );
        expect(() => take({ array: [1], count: 1.5 })).toThrow(RangeError);
        expect(() =>
            take({ array: [1], count: "2" as unknown as number }),
        ).toThrow(TypeError);
        expect(() => take({ array: "no", count: -1 })).toThrow(RangeError);
    });

    it.each([
        { count: 1n, received: "1n", scenario: "a bigint" },
        {
            count: createAnonymousFunction(),
            received: "a function",
            scenario: "an anonymous function",
        },
        {
            count: function parse() {
                return undefined;
            },
            received: "a function named parse",
            scenario: "a named function",
        },
        {
            count: [],
            received: "an array of length 0",
            scenario: "an empty array",
        },
        {
            count: [1, 2, 3],
            received: "an array of length 3",
            scenario: "an array of length 3",
        },
        { count: {}, received: "an object", scenario: "a plain object" },
        {
            count: new Date("2026-01-15T00:00:00.000Z"),
            received: "a Date",
            scenario: "a Date",
        },
        { count: new Map(), received: "a Map", scenario: "a Map" },
        { count: new Error("no"), received: "an Error", scenario: "an Error" },
    ])("names $scenario as the received count", ({ count, received }) => {
        expect(() => take({ array: [1], count: count as never })).toThrow(
            new TypeError(
                `take: expected "count" to be a finite integer greater than or equal to 0, but received ${received}.`,
            ),
        );
    });

    it("concatenates with drop to recover the original items", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer(), { maxLength: 20 }),
                fc.nat({ max: 25 }),
                (values, count) => {
                    const taken = take({ array: values, count });
                    const dropped = drop({ array: values, count });
                    expect([...(taken ?? []), ...(dropped ?? [])]).toEqual(
                        values,
                    );
                },
            ),
            { numRuns: 25, seed: 1 },
        );
    });
});

describe("take received-value wording", () => {
    it.each([
        {
            value: new Uint8Array(2),
            received: "an Uint8Array",
            scenario: "a Uint8Array",
        },
        {
            value: createTaggedObject("Module"),
            received: "a Module",
            scenario: "a tagged object",
        },
        {
            value: createTaggedObject("URL"),
            received: "an URL",
            scenario: "a vowel-tagged object",
        },
        {
            value: Object.create(Object.create(null)),
            received: "an object",
            scenario: "a nameless object",
        },
        {
            value: createArrayWithThrowingLength(),
            received: "an object",
            scenario: "an array whose length throws",
        },
        {
            value: createFunctionWithThrowingName(),
            received: "a function",
            scenario: "a function whose name throws",
        },
        {
            value: createObjectWithThrowingTag(),
            received: "an object",
            scenario: "an object whose tag throws",
        },
    ])("names $scenario in the error message", ({ value, received }) => {
        expect(() => take({ array: [1], count: value as never })).toThrow(
            new TypeError(
                `take: expected "count" to be a finite integer greater than or equal to 0, but received ${received}.`,
            ),
        );
    });

    it("types an argument known only as an object by the real result, not undefined", () => {
        const loose: object = { array: [1, 2, 3], count: 2 };
        const result = take(loose);
        expectTypeOf(result).toEqualTypeOf<unknown[] | undefined>();
        expect(result).toEqual([1, 2]);
        expectTypeOf(take(null)).toEqualTypeOf<undefined>();
    });
});
