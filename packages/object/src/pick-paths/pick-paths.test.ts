import { describe, expect, expectTypeOf, it } from "vitest";
import { pickPaths } from "./pick-paths.js";

describe("pickPaths", () => {
    const object = Object.freeze({
        user: Object.freeze({ name: "Ann", key: "x" }),
        byId: Object.freeze({ 42: { a: 1, b: 2 } }),
        list: Object.freeze([{ a: 1 }]),
    });

    it("keeps the listed paths", () => {
        expect(pickPaths({ object, paths: ["user.name"] })).toEqual({
            user: { name: "Ann" },
        });
        expect(
            pickPaths({ object, paths: ["byId.42.a", "list[0].a", "no.path"] }),
        ).toEqual({ byId: { 42: { a: 1 } }, list: [{ a: 1 }] });
    });

    it("does not write into a value taken whole", () => {
        expect(pickPaths({ object, paths: ["user", "user.name"] })).toEqual({
            user: object.user,
        });
    });

    it("keeps the index of a whole array item", () => {
        const expected = new Array<number>(2);
        expected[1] = 6;

        expect(
            pickPaths({ object: { sizes: [5, 6, 7] }, paths: ["sizes[1]"] }),
        ).toStrictEqual({ sizes: expected });
    });

    it("skips a path that holds __proto__", () => {
        const parsed = JSON.parse('{"__proto__": {"a": 1}, "b": 2}') as object;

        expect(
            pickPaths({ object: parsed, paths: ["__proto__.a", "b"] }),
        ).toStrictEqual({ b: 2 });
    });

    it("skips the length of an array and keeps a key of that name", () => {
        expect(pickPaths({ object, paths: ["list.length"] })).toEqual({});
        expect(pickPaths({ object: [1, 2], paths: ["length"] })).toEqual([]);
        expect(
            pickPaths({ object, paths: ["list[0].a", "list.length"] }),
        ).toEqual({ list: [{ a: 1 }] });
        expect(
            pickPaths({
                object: { box: { length: 2 } },
                paths: ["box.length"],
            }),
        ).toEqual({ box: { length: 2 } });
    });

    it("types what it keeps as possibly missing", () => {
        const result = pickPaths({ object, paths: ["user.name"] });

        expectTypeOf(result.user?.name).toEqualTypeOf<"Ann" | undefined>();
        expectTypeOf(result.list?.[0]?.a).toEqualTypeOf<number | undefined>();
    });

    it("types a typed array as whole", () => {
        const result = pickPaths({
            object: { file: { bytes: new Uint8Array(1) } },
            paths: ["file.bytes"],
        });

        expectTypeOf(result.file?.bytes).toEqualTypeOf<
            Uint8Array<ArrayBuffer> | undefined
        >();
    });
});
