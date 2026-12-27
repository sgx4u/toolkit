import { describe, expect, it } from "vitest";
import { omitPaths } from "./omit-paths.js";

describe("omitPaths", () => {
    it("removes the listed paths", () => {
        const object = Object.freeze({
            user: Object.freeze({ name: "Ann", key: "x" }),
        });

        expect(omitPaths({ object, paths: ["user.key", "no.path"] })).toEqual({
            user: { name: "Ann" },
        });
    });

    it("reads indexes as positions in the input", () => {
        const object = { list: [0, 1, 2, { a: 1 }, 4] };

        expect(
            omitPaths({
                object,
                paths: ["list[0]", "list.1", "list[1]", "list[3].a"],
            }),
        ).toEqual({ list: [2, {}, 4] });
        expect(omitPaths({ object, paths: ["list[3]", "list[3].a"] })).toEqual({
            list: [0, 1, 2, 4],
        });
    });

    it("reads a class instance given whole by its own properties", () => {
        class User {
            name = "Ann";
            auth = { token: "t", kind: "k" };
        }

        expect(
            omitPaths({ object: new User(), paths: ["auth.token"] }),
        ).toStrictEqual({ name: "Ann", auth: { kind: "k" } });
        expect(omitPaths({ object: new User(), paths: [] })).toStrictEqual({
            name: "Ann",
            auth: { token: "t", kind: "k" },
        });
    });

    it("keeps empty slots at the end of an array", () => {
        const object = new Array<number>(3);
        object[0] = 1;

        expect(omitPaths({ object, paths: ["[0]"] })).toStrictEqual(
            new Array<number>(2),
        );
    });

    it("keeps empty slots and returns the input when nothing is removed", () => {
        const object = { list: new Array<number>(4) };
        object.list[3] = 3;

        const result = omitPaths({ object, paths: ["list[3].a", "no"] });

        expect(result).toBe(object);
        const sparse = new Array<number>(3);
        sparse[1] = 1;
        sparse[2] = 2;
        const expected = new Array<number>(2);
        expected[1] = 1;

        expect(omitPaths({ object: sparse, paths: ["[2]"] })).toStrictEqual(
            expected,
        );
    });

    it("ignores a path into a nested class instance", () => {
        class User {
            password = "x";
        }
        const object = { user: new User() };

        expect(omitPaths({ object, paths: ["user.password"] })).toBe(object);
    });
});
