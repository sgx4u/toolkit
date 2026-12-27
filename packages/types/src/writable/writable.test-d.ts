/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Writable } from "../index.js";

describe("Writable", () => {
    it("removes readonly and keeps optional", () => {
        expectTypeOf<
            Writable<{ readonly id: number; readonly tags?: string[] }>
        >().toEqualTypeOf<{ id: number; tags?: string[] }>();
    });

    it("changes arrays and tuples", () => {
        expectTypeOf<Writable<readonly string[]>>().toEqualTypeOf<string[]>();
        expectTypeOf<Writable<readonly [1, 2]>>().toEqualTypeOf<[1, 2]>();
    });

    it("keeps a built-in that is a member of a union", () => {
        expectTypeOf<Writable<Date | { readonly a: 1 }>>().toEqualTypeOf<
            Date | { a: 1 }
        >();
    });

    it("handles unions, index signatures, built-ins, any and never", () => {
        expectTypeOf<
            Writable<{ readonly a: 1 } | { readonly b: 2 } | null>
        >().toEqualTypeOf<{ a: 1 } | { b: 2 } | null>();
        expectTypeOf<
            Writable<{ readonly [key: string]: number }>
        >().toEqualTypeOf<{ [key: string]: number }>();
        expectTypeOf<Writable<Date>>().toEqualTypeOf<Date>();
        expectTypeOf<Writable<any>>().toBeAny();
        expectTypeOf<Writable<never>>().toBeNever();
    });
});
