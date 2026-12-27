import { describe, expectTypeOf, it } from "vitest";
import type { Entries } from "../index.js";

describe("Entries", () => {
    it("gives key and value pairs", () => {
        expectTypeOf<Entries<{ id: number; name: string }>>().toEqualTypeOf<
            (["id", number] | ["name", string])[]
        >();
    });

    it("writes number keys as text, drops symbols and keeps undefined", () => {
        const mark = Symbol("mark");
        expectTypeOf<
            Entries<{ 1: "a"; [mark]: 2; readonly note?: string }>
        >().toEqualTypeOf<(["1", "a"] | ["note", string | undefined])[]>();
    });

    it("handles arrays, index signatures, unions and never", () => {
        expectTypeOf<Entries<string[]>>().toEqualTypeOf<
            [`${number}`, string][]
        >();
        expectTypeOf<Entries<{ [key: string]: number }>>().toEqualTypeOf<
            [string, number][]
        >();
        expectTypeOf<Entries<{ a: 1 } | { b: 2 }>>().toEqualTypeOf<
            ["a", 1][] | ["b", 2][]
        >();
        expectTypeOf<Entries<never>>().toBeNever();
    });
});
