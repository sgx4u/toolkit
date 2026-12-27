import { describe, expect, expectTypeOf, it } from "vitest";
import { removeEmptyValues } from "./remove-empty-values.js";

describe("removeEmptyValues", () => {
    it("cleans nested values when deep", () => {
        const object = Object.freeze({
            a: "",
            b: 0,
            c: { d: null },
            list: [undefined, 1, []],
        });

        expect(removeEmptyValues({ object, deep: true })).toEqual({
            b: 0,
            list: [1],
        });
    });

    it("cleans only the top level by default", () => {
        expect(
            removeEmptyValues({ object: { a: [], b: false, c: { d: null } } }),
        ).toEqual({ b: false, c: { d: null } });
    });

    it("types nested keys as optional unless only the top level is cleaned", () => {
        const object = { a: { b: 1 } };
        const deep: boolean = Math.random() < 2;

        expectTypeOf(removeEmptyValues({ object })).toEqualTypeOf<
            Partial<typeof object>
        >();
        expectTypeOf(removeEmptyValues({ object, deep: false })).toEqualTypeOf<
            Partial<typeof object>
        >();
        expectTypeOf(
            removeEmptyValues({ object, deep: true }).a?.b,
        ).toEqualTypeOf<number | undefined>();
        expectTypeOf(removeEmptyValues({ object, deep }).a?.b).toEqualTypeOf<
            number | undefined
        >();
    });

    it("reads a class instance given whole by its own properties", () => {
        class User {
            name = "Ann";
            password = "x";
            note = "";
            nick = null;
        }

        expect(removeEmptyValues({ object: new User() })).toStrictEqual({
            name: "Ann",
            password: "x",
        });
    });

    it("keeps NaN, 0 and false at every level", () => {
        const object = { a: { b: [Number.NaN, 0, false, ""] } };

        expect(removeEmptyValues({ object, deep: true })).toEqual({
            a: { b: [Number.NaN, 0, false] },
        });
    });

    it("keeps a nested value that is not a plain object or array", () => {
        const date = new Date(0);
        const result = removeEmptyValues({
            object: { a: { date, set: new Set() } },
            deep: true,
        });

        expect(result.a?.date).toBe(date);
        expect(result.a?.set).toEqual(new Set());
    });

    it("removes an object that is left empty wherever it is held", () => {
        const empty = { note: "", inner: { list: [null] } };
        const object = { first: empty, list: [empty, 1, { empty }], id: 2 };

        expect(removeEmptyValues({ object, deep: true })).toEqual({
            list: [1],
            id: 2,
        });
    });

    it("points a value that contains itself to its cleaned copy", () => {
        const loop: Record<string, unknown> = { id: 1, note: "" };
        loop["self"] = loop;

        const result = removeEmptyValues({ object: loop, deep: true });

        expect(Object.keys(result)).toEqual(["id", "self"]);
        expect(result["self"]).toBe(result);

        const onlyLoop: Record<string, unknown> = {};
        onlyLoop["self"] = onlyLoop;
        const kept = removeEmptyValues({ object: { onlyLoop }, deep: true });

        expect(Object.keys(kept.onlyLoop!)).toEqual(["self"]);
    });

    it("removes an empty object without deep, and keeps one with a length of 0", () => {
        const object = { a: {}, line: { length: 0 } };

        expect(removeEmptyValues({ object })).toStrictEqual({
            line: { length: 0 },
        });
    });

    it("keeps only the items of an array, not its named properties", () => {
        const match = /(a)|(b)/.exec("xb")!;
        const empty = Object.assign([""], { note: "x" });

        expect(removeEmptyValues({ object: match })).toStrictEqual(["b", "b"]);
        expect(
            removeEmptyValues({ object: { match, empty }, deep: true }),
        ).toStrictEqual({ match: ["b", "b"] });
    });
});
