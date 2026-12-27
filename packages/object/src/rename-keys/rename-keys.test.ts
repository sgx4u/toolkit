import { describe, expect, expectTypeOf, it } from "vitest";
import { renameKeys } from "./rename-keys.js";

describe("renameKeys", () => {
    it("renames the listed keys", () => {
        const object = Object.freeze({ id: 1, nm: "Ann" });
        const renamed = renameKeys({ object, keys: { nm: "name" } });

        expect(renamed).toEqual({ id: 1, name: "Ann" });
        expect(renamed.name).toBe("Ann");
    });

    it("lets the later key win", () => {
        expect(
            renameKeys({ object: { a: 1, b: 2 }, keys: { a: "b" } }),
        ).toEqual({ b: 2 });
    });

    const user = { id: 1, nm: "Ann" };

    it("types an inline mapping of literal names exactly", () => {
        expectTypeOf(
            renameKeys({ object: user, keys: { nm: "name" } }),
        ).toEqualTypeOf<{ id: number; name: string }>();
    });

    it("promises no key for a widened mapping", () => {
        const keys: Partial<Record<keyof typeof user, string>> = {
            nm: "name",
        };

        expectTypeOf(renameKeys({ object: user, keys })).toEqualTypeOf<
            Record<string, string | number>
        >();
    });

    it("promises no key for a name that is one of several", () => {
        const name = "name" as "n" | "name";

        expectTypeOf(
            renameKeys({ object: user, keys: { nm: name } }),
        ).toEqualTypeOf<Record<string, string | number>>();
    });
});
