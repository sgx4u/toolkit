import { describe, expect, it } from "vitest";
import type { IndexByArgumentsType } from "./index-by.type.js";
import { indexBy } from "./index-by.js";

type RowType = {
    id: string;
    name: string;
};

function* generate(): Generator<RowType, void, unknown> {
    yield { id: "a", name: "one" };
}

function sparse(): RowType[] {
    const array: RowType[] = [];
    array[0] = { id: "a", name: "one" };
    array[2] = { id: "a", name: "three" };
    return array;
}

describe("indexBy", () => {
    it("stores a __proto__ key as an own property", () => {
        const result = indexBy({
            array: ["__proto__"],
            by: (item: string) => item,
        });

        expect(Object.getPrototypeOf(result)).toBeNull();
        expect(
            Object.getOwnPropertyDescriptor(result, "__proto__")?.value,
        ).toBe("__proto__");
    });

    it("keeps the last item for a key by default", () => {
        const rows: RowType[] = [
            { id: "a", name: "one" },
            { id: "b", name: "two" },
            { id: "a", name: "three" },
        ];
        const indexByArguments: IndexByArgumentsType<RowType> = {
            array: rows,
            by: "id",
        };
        const result = indexBy(indexByArguments);
        expect(result).toEqual({
            a: { id: "a", name: "three" },
            b: { id: "b", name: "two" },
        });
        expect(Object.keys(result ?? {})).toEqual(["a", "b"]);
        expect(result).not.toBe(rows);
    });

    it("keeps the first item when onConflict is first", () => {
        expect(
            indexBy({
                array: [
                    { id: "a", name: "one" },
                    { id: "a", name: "two" },
                ],
                by: "id",
                onConflict: "first",
            }),
        ).toEqual({ a: { id: "a", name: "one" } });
    });

    it("throws a RangeError when onConflict is throw and a key repeats", () => {
        expect(() =>
            indexBy({
                array: ["a", "a"],
                by: (item: string) => item,
                onConflict: "throw",
            }),
        ).toThrow(
            new RangeError(
                'indexBy: expected "by" not to produce a duplicate key while "onConflict" is "throw", but received "a".',
            ),
        );
    });

    it("returns an empty record for an empty array", () => {
        const array: RowType[] = [];
        const result = indexBy({ array, by: "id" });
        expect(result).toEqual({});
        expect(result).not.toBe(array);
    });

    it("returns undefined for a non-object and for a non-array field", () => {
        expect(indexBy(null)).toBeUndefined();
        expect(indexBy("text")).toBeUndefined();
        expect(indexBy(generate)).toBeUndefined();
        const invalidArrays = [
            null,
            {},
            "text",
            new Uint8Array([1]),
            new Set(["a"]),
            generate(),
        ];
        for (const array of invalidArrays) {
            expect(
                indexBy({ array: array as never, by: (item: unknown) => item }),
            ).toBeUndefined();
        }
    });

    it("does not mutate a frozen array", () => {
        const array = Object.freeze([{ id: "a", name: "one" }]);
        expect(indexBy({ array, by: "id" })).toEqual({
            a: { id: "a", name: "one" },
        });
        expect(array).toEqual([{ id: "a", name: "one" }]);
    });

    it("copies holes as undefined", () => {
        expect(
            indexBy({
                array: sparse(),
                by: (item) => item?.id ?? "hole",
                onConflict: "first",
            }),
        ).toEqual({
            a: { id: "a", name: "one" },
            hole: undefined,
        });
    });

    it("throws when by or onConflict is invalid", () => {
        expect(() => indexBy({ array: [{ id: "a" }] } as never)).toThrow(
            TypeError,
        );
        expect(() =>
            indexBy({ array: [{ id: "a" }], by: {} as never }),
        ).toThrow(TypeError);
        expect(() =>
            indexBy({
                array: [{ id: "a", name: "one" }],
                by: "id",
                onConflict: "middle" as never,
            }),
        ).toThrow(RangeError);
        expect(() =>
            indexBy({
                array: "text" as never,
                by: "id",
                onConflict: "nope" as never,
            }),
        ).toThrow(RangeError);
    });
});

describe("indexBy with a symbol key", () => {
    it("uses the symbol's own text as the record key", () => {
        expect(indexBy({ array: [1, 2], by: () => Symbol("tag") })).toEqual({
            "Symbol(tag)": 2,
        });
    });

    it("returns a null-prototype record that stores __proto__ as an own key", () => {
        const index = indexBy({
            array: [{ id: "__proto__" }, { id: "a" }],
            by: "id",
        });

        expect(Object.getPrototypeOf(index)).toBeNull();
        expect(Object.keys(index ?? {})).toEqual(["__proto__", "a"]);
        expect(index?.["__proto__"]).toEqual({ id: "__proto__" });
        expect(index?.["toString"]).toBeUndefined();
    });
});
