import { describe, expect, it } from "vitest";
import { getPath } from "../get-path/get-path.js";
import { setPath } from "./set-path.js";

describe("setPath", () => {
    const object = Object.freeze({
        a: Object.freeze({ b: 1 }),
        keep: {},
        date: new Date(0),
    });

    it("writes into copies", () => {
        const result = setPath({ object, path: "a.c[0]", value: 2 });

        expect(result.a).toEqual({ b: 1, c: [2] });
        expect(result.keep).toBe(object.keep);
        expect(object.a).toEqual({ b: 1 });
    });

    it("replaces a primitive on the way", () => {
        expect(setPath({ object: { a: 1 }, path: "a.b", value: 2 })).toEqual({
            a: { b: 2 },
        });
        expect(setPath({ object: { a: null }, path: "a.b", value: 2 })).toEqual(
            { a: { b: 2 } },
        );
        expect(setPath({ object: [1], path: "[1]", value: 2 })).toEqual([1, 2]);
        expect(
            setPath({
                object: { byId: {} },
                path: "byId.4000000000",
                value: 1,
            }),
        ).toEqual({ byId: { "4000000000": 1 } });
    });

    it.each(["", "__proto__.admin", "date.year", "x.list[4000000000]"])(
        "returns the input for %j",
        (path) => {
            expect(setPath({ object, path, value: 1 })).toBe(object);
            expect(({} as Record<string, unknown>)["admin"]).toBeUndefined();
        },
    );

    it("writes an ordinary constructor key without touching a prototype", () => {
        const written = setPath({
            object: {},
            path: "constructor.prototype.admin",
            value: 1,
        });

        expect(written).toEqual({ constructor: { prototype: { admin: 1 } } });
        expect(({} as Record<string, unknown>)["admin"]).toBeUndefined();
    });

    it("creates an object for a number after a dot", () => {
        expect(
            setPath({ object: {}, path: "byId.42.name", value: "x" }),
        ).toEqual({ byId: { 42: { name: "x" } } });
        expect(
            setPath({ object: { a: [1, 2] }, path: "a.1", value: 3 }),
        ).toEqual({ a: [1, 3] });
    });

    it.each([-1, 4e9, "abc", 0])(
        "does not write the length of an array (%s)",
        (value) => {
            const object = { a: [1] };

            expect(setPath({ object, path: "a.length", value })).toBe(object);
            expect(setPath({ object, path: "a.length.b", value })).toBe(object);
        },
    );

    it.each([-1, 1.5, "name", "01"])(
        "does not write a named property of an array (%s)",
        (key) => {
            const object = { list: [1, 2] };

            expect(setPath({ object, path: ["list", key], value: 9 })).toBe(
                object,
            );
            expect(
                setPath({ object, path: ["list", key, "a"], value: 9 }),
            ).toBe(object);
        },
    );

    it("does not go into a function", () => {
        const object = { run: (): void => {} };

        expect(setPath({ object, path: "run.a", value: 1 })).toBe(object);
    });

    it("writes to and inside an item that exists at any index", () => {
        const list: unknown[] = Array.from({ length: 100_010 }, () => ({
            n: 1,
        }));

        const inside = setPath({
            object: { list },
            path: "list[100005].n",
            value: 2,
        });
        const whole = setPath({ object: list, path: [100_009], value: 3 });

        expect(inside.list[100_005]).toEqual({ n: 2 });
        expect(list[100_005]).toEqual({ n: 1 });
        expect(whole).toHaveLength(100_010);
        expect(whole[100_009]).toBe(3);
    });

    it("does not make an array longer than 100001 items", () => {
        const long = { list: Array.from({ length: 100_001 }, () => 1) };

        expect(setPath({ object: long, path: "list[100001]", value: 1 })).toBe(
            long,
        );
        expect(
            setPath({ object: long, path: "list[100001].n", value: 1 }),
        ).toBe(long);

        const short = { list: [1] };
        expect(setPath({ object: short, path: "list[100001]", value: 1 })).toBe(
            short,
        );
        expect(
            setPath({ object: short, path: "list[100000]", value: 1 }).list,
        ).toHaveLength(100_001);
        expect(setPath({ object: short, path: "new[100001]", value: 1 })).toBe(
            short,
        );
    });

    it("writes a path of 500 segments and not a longer one", () => {
        const object = {};
        const path = Array.from({ length: 500 }, () => "a");

        const written = setPath({ object, path, value: 1 });

        expect(getPath({ object: written, path })).toBe(1);
        expect(setPath({ object, path: [...path, "a"], value: 1 })).toBe(
            object,
        );
    });
});
