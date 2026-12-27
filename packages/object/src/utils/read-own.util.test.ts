import { describe, expect, it } from "vitest";
import { readOwn } from "./read-own.util.js";

describe("readOwn", () => {
    it("returns plain objects and arrays themselves", () => {
        const object = { a: 1 };
        const list = [1];

        expect(readOwn(object)).toBe(object);
        expect(readOwn(list)).toBe(list);
    });

    it("copies the own properties of a class instance", () => {
        class User {
            name = "Ann";
            greet(): string {
                return this.name;
            }
        }

        expect(readOwn(new User())).toStrictEqual({ name: "Ann" });
    });
});
