import { describe, expect, it } from "vitest";
import { sortKeys } from "./sort-keys.js";

describe("sortKeys", () => {
    it("sorts the top level", () => {
        const sorted = sortKeys({
            object: Object.freeze({ b: { d: 1, c: 2 }, a: 1 }),
        });

        expect(Object.keys(sorted)).toEqual(["a", "b"]);
        expect(Object.keys(sorted.b)).toEqual(["d", "c"]);
    });

    it("sorts nested objects when deep", () => {
        const sorted = sortKeys({
            object: { list: [{ d: 1, c: 2 }] },
            deep: true,
        });

        expect(Object.keys(sorted.list[0]!)).toEqual(["c", "d"]);
    });

    it("keeps every value that is not a plain object or array", () => {
        const object = { list: [2, 1], at: new Date(0), a: null, n: 1 };
        const sorted = sortKeys({ object, deep: true });

        expect(sorted).toStrictEqual(object);
        expect(sorted.at).toBe(object.at);
    });

    it("makes a class instance given whole a plain object", () => {
        class Box {
            b = 2;
            a = 1;
        }
        const result = sortKeys({ object: new Box() });

        expect(result).toStrictEqual({ a: 1, b: 2 });
        expect(Object.keys(result)).toEqual(["a", "b"]);
    });
});
