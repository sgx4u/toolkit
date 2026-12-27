import { describe, expect, it } from "vitest";
import { flattenObject } from "./flatten-object.js";

describe("flattenObject", () => {
    it("flattens nested objects and arrays", () => {
        const date = new Date(0);
        const object = Object.freeze({
            a: Object.freeze({ b: [1, 2] }),
            empty: {},
            date,
        });

        expect(flattenObject(object)).toEqual({
            "a.b[0]": 1,
            "a.b[1]": 2,
            empty: {},
            date,
        });
        expect(flattenObject([{ a: 1 }])).toEqual({ "[0].a": 1 });
        expect(flattenObject({})).toEqual({});
    });

    it("keeps a repeating value as a value", () => {
        const object: Record<string, unknown> = { a: {} };
        (object["a"] as Record<string, unknown>)["self"] = object;

        expect(flattenObject(object)).toEqual({ "a.self": object });
    });

    it("reads a class instance given whole by its own properties", () => {
        class User {
            name = "Ann";
            password = "x";
            note = "";
            nick = null;
        }

        expect(flattenObject(new User())).toStrictEqual({
            name: "Ann",
            password: "x",
            note: "",
            nick: null,
        });
    });

    it("flattens an object of a loop once", () => {
        const loop: Record<string, unknown> = { id: 1 };
        loop["self"] = loop;
        const shared = { id: 2 };

        expect(
            flattenObject({ a: loop, b: loop, c: shared, d: shared }),
        ).toEqual({
            "a.id": 1,
            "a.self": loop,
            b: loop,
            "c.id": 2,
            "d.id": 2,
        });
    });

    it("writes a key with a dot as it is, and keeps the later of two equal paths", () => {
        expect(flattenObject({ "a.b": 1 })).toEqual({ "a.b": 1 });
        expect(flattenObject({ "a.b": 1, a: { b: 2 } })).toEqual({ "a.b": 2 });
    });

    it("names a property of an array that is not an item", () => {
        const match = /b/.exec("ab");

        expect(flattenObject({ match })).toEqual({
            "match[0]": "b",
            "match.index": 1,
            "match.input": "ab",
            "match.groups": undefined,
        });
    });

    it("writes a number-like key of an object as a name, not as an index", () => {
        expect(flattenObject({ a: { 0: "x" }, 1: "y" })).toEqual({
            "a.0": "x",
            1: "y",
        });
    });
});
