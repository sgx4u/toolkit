/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Simplify } from "../index.js";

describe("Simplify", () => {
    it("merges an intersection and keeps modifiers", () => {
        expectTypeOf<
            Simplify<{ readonly id: number } & { name?: string }>
        >().toEqualTypeOf<{ readonly id: number; name?: string }>();
    });

    it("keeps any, never, unknown, null and undefined", () => {
        expectTypeOf<Simplify<any>>().toBeAny();
        expectTypeOf<Simplify<never>>().toBeNever();
        expectTypeOf<Simplify<unknown>>().toBeUnknown();
        expectTypeOf<Simplify<string | null | undefined>>().toEqualTypeOf<
            string | null | undefined
        >();
    });

    it("flattens each member of a union", () => {
        expectTypeOf<
            Simplify<({ a: 1 } & { b: 2 }) | { c: 3 } | null>
        >().toEqualTypeOf<{ a: 1; b: 2 } | { c: 3 } | null>();
    });

    it("keeps a built-in that is a member of a union", () => {
        expectTypeOf<Simplify<Date | { a: 1 }>>().toEqualTypeOf<
            Date | { a: 1 }
        >();
    });

    it("keeps arrays, tuples, functions, dates and index signatures", () => {
        expectTypeOf<Simplify<string[]>>().toEqualTypeOf<string[]>();
        expectTypeOf<Simplify<readonly [1, 2?]>>().toEqualTypeOf<
            readonly [1, 2?]
        >();
        expectTypeOf<Simplify<Date>>().toEqualTypeOf<Date>();
        expectTypeOf<Simplify<() => 1>>().toEqualTypeOf<() => 1>();
        expectTypeOf<
            Simplify<{ [key: string]: number } & { id: number }>
        >().toEqualTypeOf<{ [key: string]: number; id: number }>();
    });
});
