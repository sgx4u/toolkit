import { describe, expect, it } from "vitest";
import type { GroupByKeysArgumentsType } from "./group-by-keys.type.js";
import { groupByKeys } from "./group-by-keys.js";

type RowType = {
    city: string;
    kind: string;
};

function* generate(): Generator<RowType, void, unknown> {
    yield { city: "Paris", kind: "a" };
}

function sparse(): string[] {
    const array: string[] = [];
    array[0] = "a";
    array[2] = "b";
    return array;
}

describe("groupByKeys", () => {
    it("stores a __proto__ key as an own property", () => {
        const result = groupByKeys({
            array: [{ kind: "__proto__" }],
            keys: ["kind"],
        });

        expect(Object.getPrototypeOf(result)).toBeNull();
        expect(
            Object.getOwnPropertyDescriptor(result, "__proto__")?.value,
        ).toEqual([{ kind: "__proto__" }]);
    });

    it("nests one object per key and keeps items at the deepest level", () => {
        const rows: RowType[] = [
            { city: "Paris", kind: "a" },
            { city: "Paris", kind: "b" },
            { city: "Lima", kind: "a" },
        ];
        const groupByKeysArguments: GroupByKeysArgumentsType<RowType> = {
            array: rows,
            keys: ["city", "kind"],
        };
        expect(groupByKeys(groupByKeysArguments)).toEqual({
            Paris: {
                a: [{ city: "Paris", kind: "a" }],
                b: [{ city: "Paris", kind: "b" }],
            },
            Lima: {
                a: [{ city: "Lima", kind: "a" }],
            },
        });
    });

    it("returns a shallow copy when keys is empty", () => {
        const array = [1, 2, 3];
        const result = groupByKeys({ array, keys: [] });
        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array and empty keys", () => {
        const array: number[] = [];
        const result = groupByKeys({ array, keys: [] });
        expect(result).toEqual([]);
        expect(result).not.toBe(array);
        expect(groupByKeys({ array, keys: ["id"] })).toEqual({});
    });

    it("documents that distinct objects collide as [object Object]", () => {
        const left = { id: 1 };
        const right = { id: 2 };
        expect(
            groupByKeys({
                array: [left, right],
                keys: [(item: { id: number }) => item],
            }),
        ).toEqual({ "[object Object]": [left, right] });
    });

    it("returns undefined for a non-object and for a non-array field", () => {
        expect(groupByKeys(null)).toBeUndefined();
        expect(groupByKeys("text")).toBeUndefined();
        expect(groupByKeys(generate)).toBeUndefined();
        const invalidArrays = [
            null,
            {},
            "text",
            new Uint8Array([1]),
            new Set([1]),
            generate(),
        ];
        for (const array of invalidArrays) {
            expect(
                groupByKeys({ array: array as never, keys: ["id"] }),
            ).toBeUndefined();
        }
    });

    it("does not mutate a frozen array", () => {
        const array = Object.freeze([{ city: "Paris", kind: "a" }]);
        const result = groupByKeys({ array, keys: ["city"] });
        expect(result).toEqual({
            Paris: [{ city: "Paris", kind: "a" }],
        });
        expect(array).toEqual([{ city: "Paris", kind: "a" }]);
    });

    it("copies holes as undefined", () => {
        expect(
            groupByKeys({ array: sparse(), keys: [(item) => item] }),
        ).toEqual({
            a: ["a"],
            undefined: [undefined],
            b: ["b"],
        });
    });

    it("throws when keys is not an array or an entry is not an iteratee", () => {
        expect(() =>
            groupByKeys({ array: [1], keys: "city" as never }),
        ).toThrow(TypeError);
        expect(() => groupByKeys({ array: [1], keys: [{}] as never })).toThrow(
            TypeError,
        );
        expect(() =>
            groupByKeys({ array: "text" as never, keys: null as never }),
        ).toThrow(TypeError);
        expect(() => groupByKeys({ array: [1] } as never)).toThrow(TypeError);
    });
});

describe("groupByKeys with a symbol key", () => {
    it("uses the symbol's own text as the record key", () => {
        expect(
            groupByKeys({ array: [1, 2], keys: [() => Symbol("tag")] }),
        ).toEqual({ "Symbol(tag)": [1, 2] });
    });

    it("returns null-prototype records that store __proto__ as an own key", () => {
        const groups = groupByKeys({
            array: [{ first: "__proto__", second: "constructor" }],
            keys: ["first", "second"],
        }) as Record<string, Record<string, unknown[]>>;

        expect(Object.getPrototypeOf(groups)).toBeNull();
        expect(Object.keys(groups)).toEqual(["__proto__"]);
        const inner = groups["__proto__"] as Record<string, unknown[]>;
        expect(Object.getPrototypeOf(inner)).toBeNull();
        expect(Object.keys(inner)).toEqual(["constructor"]);
        expect(groups["valueOf"]).toBeUndefined();
    });
});

describe("groupByKeys with a bad key entry", () => {
    it("names the entry, not the list", () => {
        expect(() =>
            groupByKeys({ array: [1], keys: ["city", {}] as never }),
        ).toThrow(
            new TypeError(
                'groupByKeys: expected "keys[1]" to be a property key or a function, but received an object.',
            ),
        );
    });
});
