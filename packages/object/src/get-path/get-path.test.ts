import { describe, expect, expectTypeOf, it } from "vitest";
import { getPath } from "./get-path.js";
import type { GetPathArgumentsType } from "./get-path.type.js";

describe("getPath", () => {
    const object = Object.freeze({ users: [{ name: "Ann" }], none: null });

    it.each([
        ["users[0].name", "Ann"],
        ["users.0.name", "Ann"],
        [["users", 0, "name"], "Ann"],
        ["users.length", 1],
        ["none", null],
        ["users[3].name", undefined],
        ["none.a", undefined],
        ["users[0].name.length", undefined],
        ["__proto__", undefined],
        ["", undefined],
    ])("reads %j", (path, expected) => {
        expect(getPath({ object, path })).toBe(expected);
    });

    it("returns the fallback", () => {
        expect(getPath({ object: {}, path: "a.b", fallback: 0 })).toBe(0);
    });

    it("takes its type from the type parameter, or else from the fallback", () => {
        const path = "users[0].name";
        const named = getPath<string | null>({ object, path, fallback: null });

        expectTypeOf(named).toEqualTypeOf<string | null>();
        expect(named).toBe("Ann");
        expectTypeOf(
            getPath({ object, path: "age", fallback: 0 }),
        ).toEqualTypeOf<number>();
        expectTypeOf(getPath({ object, path })).toBeUnknown();
    });

    it("types the result as maybe missing without a sure fallback", () => {
        const path = "age";
        const maybe = [1].at(5);
        const read = (options: GetPathArgumentsType<number>) =>
            getPath(options);

        expectTypeOf(getPath<number>({ object, path })).toEqualTypeOf<
            number | undefined
        >();
        expectTypeOf(getPath({ object, path, fallback: maybe })).toEqualTypeOf<
            number | undefined
        >();
        expectTypeOf(read).returns.toEqualTypeOf<number | undefined>();
        expect(read({ object, path })).toBeUndefined();
        expect(getPath({ object: { age: undefined }, path, fallback: 0 })).toBe(
            0,
        );
    });
});
