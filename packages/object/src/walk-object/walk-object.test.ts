import { describe, expect, it } from "vitest";
import { walkObject } from "./walk-object.js";

describe("walkObject", () => {
    it("visits parents before children", () => {
        const paths: string[] = [];
        walkObject({
            object: Object.freeze({ a: [1] }),
            visit: (_value, path) => paths.push(path.join(".")),
        });

        expect(paths).toEqual(["a", "a.0"]);
    });

    it("does not go into text, null, a date or a nested class instance", () => {
        class Box {
            size = 1;
        }
        const paths: string[] = [];
        walkObject({
            object: { a: "text", b: null, c: new Date(0), d: new Box() },
            visit: (_value, path) => paths.push(path.join(".")),
        });

        expect(paths).toEqual(["a", "b", "c", "d"]);
    });

    it("stops at a cycle", () => {
        const object: Record<string, unknown> = {};
        object["self"] = object;
        let count = 0;
        walkObject({ object, visit: () => (count += 1) });

        expect(count).toBe(1);
    });

    it("reads a class instance given whole by its own properties", () => {
        class Box {
            size = 1;
        }
        const seen: unknown[] = [];
        walkObject({ object: new Box(), visit: (value) => seen.push(value) });

        expect(seen).toStrictEqual([1]);
    });

    it("enters an object of a loop once and a shared one at each place", () => {
        const shared = { id: 1 };
        const loop: Record<string, unknown> = { shared };
        loop["self"] = loop;
        const paths: string[] = [];

        walkObject({
            object: { a: loop, b: loop, c: shared },
            visit: (_value, path) => paths.push(path.join(".")),
        });

        expect(paths).toEqual([
            "a",
            "a.shared",
            "a.shared.id",
            "a.self",
            "b",
            "c",
            "c.id",
        ]);
    });

    it("names a property of an array that is not an item", () => {
        const match = /b/.exec("ab");
        const paths: unknown[] = [];
        walkObject({ object: { match }, visit: (_, path) => paths.push(path) });

        expect(paths).toEqual([
            ["match"],
            ["match", 0],
            ["match", "index"],
            ["match", "input"],
            ["match", "groups"],
        ]);
    });

    it("gives a number-like key of an object as text", () => {
        const paths: unknown[] = [];
        walkObject({
            object: { a: { 0: "x" } },
            visit: (_value, path) => paths.push(path),
        });

        expect(paths).toEqual([["a"], ["a", "0"]]);
    });

    it("enters a loop of three objects once, wherever it is held", () => {
        const first: Record<string, unknown> = { id: 1 };
        first["next"] = { id: 2, next: { id: 3, next: first } };
        const ids: unknown[] = [];

        walkObject({
            object: { a: first, b: first },
            visit: (value, path) => {
                if (path.at(-1) === "id") ids.push(value);
            },
        });

        expect(ids).toEqual([1, 2, 3]);
    });

    it("enters an object of a loop where a shared object that holds it is met first", () => {
        const company: Record<string, unknown> = { name: "Org" };
        company["parent"] = company;
        const customer = { company };
        const paths: string[] = [];

        walkObject({
            object: { order: { customer }, customer },
            visit: (_value, path) => paths.push(path.join(".")),
        });

        expect(paths).toEqual([
            "order",
            "order.customer",
            "order.customer.company",
            "order.customer.company.name",
            "order.customer.company.parent",
            "customer",
            "customer.company",
        ]);
    });
});
