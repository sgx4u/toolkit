import { describe, expect, it } from "vitest";
import { hasPath } from "../has-path/has-path.js";
import { setPath } from "../set-path/set-path.js";
import { unsetPath } from "./unset-path.js";

describe("unsetPath", () => {
    const object = Object.freeze({
        a: Object.freeze({ b: 1, c: 2 }),
        list: Object.freeze([1, 2, 3]),
    });

    it("removes a key or an item", () => {
        expect(unsetPath({ object, path: "a.b" }).a).toEqual({ c: 2 });
        expect(unsetPath({ object, path: "list[1]" }).list).toEqual([1, 3]);
        expect(unsetPath({ object, path: "a" })).toEqual({ list: [1, 2, 3] });
        expect(unsetPath({ object: [1, 2], path: "[0]" })).toEqual([2]);
    });

    it.each(["", "a.z", "list.length", "list.-1", "a.constructor"])(
        "returns the input for %j",
        (path) => {
            expect(unsetPath({ object, path })).toBe(object);
        },
    );

    it("removes an empty slot, and nothing past the end", () => {
        const sparse = new Array<number>(2);
        sparse[1] = 1;

        expect(unsetPath({ object: sparse, path: "[0]" })).toStrictEqual([1]);
        expect(unsetPath({ object: sparse, path: "[2]" })).toBe(sparse);
        expect(unsetPath({ object: sparse, path: "[0].a" })).toBe(sparse);
    });

    it("does not remove a named property of an array", () => {
        const match = "ab".match(/(a)/)!;

        expect(unsetPath({ object: match, path: "index" })).toBe(match);
        expect(unsetPath({ object: { match }, path: "match.input.x" })).toEqual(
            {
                match,
            },
        );
    });

    it("removes an item, and a value inside one, at any index", () => {
        const list = Array.from({ length: 100_010 }, () => ({ n: 1 }));

        expect(
            unsetPath({ object: { list }, path: "list[100005].n" })
                .list[100_005],
        ).toEqual({});
        expect(
            unsetPath({ object: { list }, path: "list[100005]" }).list,
        ).toHaveLength(100_009);
    });

    it("removes a path of 500 segments and not a longer one", () => {
        const path = Array.from({ length: 500 }, () => "a");
        const object = setPath({ object: {}, path, value: { a: 1 } });

        expect(hasPath({ object: unsetPath({ object, path }), path })).toBe(
            false,
        );
        expect(unsetPath({ object, path: [...path, "a"] })).toBe(object);
    });
});
