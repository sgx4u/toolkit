import { describe, expect, it } from "vitest";
import { padArrayStart } from "./pad-array-start.js";

function* generate(): Generator<number, void, unknown> {
    yield 1;
}

const invalidArrays: readonly (readonly [string, unknown])[] = [
    ["null", null],
    ["an empty object", {}],
    ["a string", "text"],
    ["a typed array", new Uint8Array()],
    ["a set", new Set()],
    ["a generator", generate()],
];

describe("padArrayStart", () => {
    it("pads the start until length", () => {
        expect(padArrayStart({ array: [1, 2], length: 4, value: 0 })).toEqual([
            0, 0, 1, 2,
        ]);
    });

    it("repeats the same value reference", () => {
        const value = { id: 0 };
        const result = padArrayStart({
            array: [] as Array<{ id: number }>,
            length: 2,
            value,
        });

        expect(result?.[0]).toBe(value);
        expect(result?.[1]).toBe(value);
    });

    it("returns a shallow copy when the array is already long enough", () => {
        const array = [1, 2, 3];
        const result = padArrayStart({ array, length: 2, value: 0 });

        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
        expect(padArrayStart({ array, length: 3, value: 0 })).toEqual([
            1, 2, 3,
        ]);
    });

    it("pads an empty array", () => {
        expect(padArrayStart({ array: [], length: 2, value: 1 })).toEqual([
            1, 1,
        ]);
        const empty: number[] = [];
        const result = padArrayStart({ array: empty, length: 0, value: 1 });

        expect(result).toEqual([]);
        expect(result).not.toBe(empty);
    });

    it("types a primitive as undefined and accepts any object", () => {
        const fromNull: undefined = padArrayStart(null);
        const fromText: undefined = padArrayStart("text");
        const record: object = { length: 1 };

        expect(fromNull).toBeUndefined();
        expect(fromText).toBeUndefined();
        expect(padArrayStart(record)).toBeUndefined();
    });

    it("returns undefined for a non-object", () => {
        expect(padArrayStart(null as never)).toBeUndefined();
        expect(padArrayStart("text" as never)).toBeUndefined();
        expect(padArrayStart(generate as never)).toBeUndefined();
    });

    it.each(invalidArrays)(
        "returns undefined when array is %s and length is valid",
        (_label, array) => {
            expect(
                padArrayStart({ array: array as never, length: 2, value: 0 }),
            ).toBeUndefined();
        },
    );

    it("throws when length is not a non-negative integer", () => {
        expect(() => padArrayStart({} as never)).toThrow(TypeError);
        expect(() =>
            padArrayStart({ array: [1], length: -1, value: 0 }),
        ).toThrow(RangeError);
        expect(() =>
            padArrayStart({ array: [1], length: 1.5, value: 0 }),
        ).toThrow(RangeError);
        expect(() =>
            padArrayStart({ array: [1], length: "2" as never, value: 0 }),
        ).toThrow(TypeError);
        expect(() => padArrayStart({ length: -1 } as never)).toThrow(
            RangeError,
        );
        expect(() => padArrayStart({ array: [1], value: 0 } as never)).toThrow(
            TypeError,
        );
    });

    it("does not mutate a frozen array and returns a new reference", () => {
        const array = Object.freeze([1, 2]);
        const result = padArrayStart({ array, length: 4, value: 0 });

        expect(result).toEqual([0, 0, 1, 2]);
        expect(result).not.toBe(array);
        expect(array).toEqual([1, 2]);
    });

    it("treats a sparse hole as undefined", () => {
        // eslint-disable-next-line no-sparse-arrays -- hole under test
        const array = [1, , 3] as number[];
        const result = padArrayStart({ array, length: 4, value: 0 });

        expect(result).toEqual([0, 1, undefined, 3]);
        expect(2 in (result ?? [])).toBe(true);
        expect(1 in array).toBe(false);
    });

    it("throws RangeError when length is longer than an array can be", () => {
        expect(() =>
            padArrayStart({ array: [], length: 2 ** 32, value: 0 }),
        ).toThrow(
            'padArrayStart: expected "length" to be an integer from 0 through 4294967295, but received 4294967296.',
        );
        expect(() =>
            padArrayStart({ array: "x" as never, length: 2 ** 40, value: 0 }),
        ).toThrow(RangeError);
    });

    it("throws before adding more than 1,000,000 pad items", () => {
        expect(
            padArrayStart({ array: [1], length: 1001, value: 0 }),
        ).toHaveLength(1001);
        expect(() =>
            padArrayStart({ array: [1], length: 1e9, value: 0 }),
        ).toThrow(
            new RangeError(
                'padArrayStart: expected "length" to be small enough to build at most 1000000 pad items, not 999999999, but received 1000000000.',
            ),
        );
    });
});

describe("padArrayStart at the result limit", () => {
    it("adds exactly 1,000,000 pad items and throws at 1,000,001", () => {
        expect(
            padArrayStart({ array: [1], length: 1_000_001, value: 0 }),
        ).toHaveLength(1_000_001);
        expect(() =>
            padArrayStart({ array: [1], length: 1_000_002, value: 0 }),
        ).toThrow(RangeError);
    });

    it("counts only the added pad items, not the source items", () => {
        const array = new Array<number>(1_500_000);
        expect(
            padArrayStart({ array, length: 2_500_000, value: 0 }),
        ).toHaveLength(2_500_000);
        expect(() =>
            padArrayStart({
                array,
                length: array.length + 1_000_001,
                value: 0,
            }),
        ).toThrow(RangeError);
    });
});
