import { describe, expect, it } from "vitest";
import { mapValuesDeep } from "./map-values-deep.js";

const trim = (value: unknown): unknown =>
    typeof value === "string" ? value.trim() : value;

describe("mapValuesDeep", () => {
    it("maps the leaves of a form body", () => {
        const object = Object.freeze({
            name: " Ann ",
            tags: Object.freeze([" a "]),
            address: Object.freeze({ city: " Pune ", pin: 411001 }),
        });

        expect(mapValuesDeep({ object, mapper: trim })).toEqual({
            name: "Ann",
            tags: ["a"],
            address: { city: "Pune", pin: 411001 },
        });
    });

    it("gives the mapper the path of each leaf", () => {
        const paths: unknown[] = [];
        const shared = { b: 1 };
        mapValuesDeep({
            object: { a: [shared], c: shared },
            mapper: (_value, path) => paths.push(path),
        });

        expect(paths).toEqual([
            ["a", 0, "b"],
            ["c", "b"],
        ]);
    });

    it("passes dates, maps, instances and empty values to the mapper", () => {
        class Price {}
        const leaves = [new Date(0), new Map(), new Price(), null, undefined];
        const seen: unknown[] = [];
        mapValuesDeep({ object: leaves, mapper: (value) => seen.push(value) });

        expect(seen).toEqual(leaves);
    });

    it("copies empty containers, a root array and array holes", () => {
        const sparse = new Array<number>(3);
        sparse[0] = 1;
        const result = mapValuesDeep<unknown[]>({
            object: [{}, [], sparse],
            mapper: (value) => value,
        });

        expect(result).toEqual([{}, [], sparse]);
        expect((result[2] as number[]).length).toBe(3);
    });

    it("points a cycle to the copy", () => {
        const object: Record<string, unknown> = { a: " x " };
        object["self"] = object;
        const result = mapValuesDeep({ object, mapper: trim });

        expect(result["self"]).toBe(result);
        expect(result["a"]).toBe("x");
    });

    it("keeps what is below the depth limit", () => {
        let object: Record<string, unknown> = { end: " x " };
        for (let level = 0; level < 600; level += 1) object = { a: object };

        expect(() => mapValuesDeep({ object, mapper: trim })).not.toThrow();
    });

    it("keeps a __proto__ key as data", () => {
        const object = JSON.parse('{"__proto__": {"a": " x "}}') as object;
        const result = mapValuesDeep({ object, mapper: trim });

        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
        expect(Object.keys(result)).toEqual(["__proto__"]);
    });

    it("maps a shared object at each place and one of a loop once", () => {
        const shared = { n: 1 };
        const loop: Record<string, unknown> = { n: 2 };
        loop["self"] = loop;
        const paths: string[] = [];

        const result = mapValuesDeep<Record<string, unknown>>({
            object: { a: shared, b: shared, c: loop, d: loop },
            mapper: (_value, path) => {
                paths.push(path.join("."));
                return path[0];
            },
        });

        expect(paths).toEqual(["a.n", "b.n", "c.n"]);
        expect(result["b"]).toEqual({ n: "b" });
        expect(result["d"]).toBe(result["c"]);
    });
});
