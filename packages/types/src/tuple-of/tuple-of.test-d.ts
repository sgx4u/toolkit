/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { TupleOf } from "../index.js";

describe("TupleOf", () => {
    it("builds a tuple of the length", () => {
        expectTypeOf<TupleOf<number, 3>>().toEqualTypeOf<
            [number, number, number]
        >();
        expectTypeOf<TupleOf<string, 0>>().toEqualTypeOf<[]>();
        expectTypeOf<TupleOf<0, 500>["length"]>().toEqualTypeOf<500>();
    });

    it("handles a union, a wide and a wrong length", () => {
        expectTypeOf<TupleOf<1, 1 | 2>>().toEqualTypeOf<[1] | [1, 1]>();
        expectTypeOf<TupleOf<1, number>>().toEqualTypeOf<1[]>();
        expectTypeOf<TupleOf<1, any>>().toEqualTypeOf<1[]>();
        expectTypeOf<TupleOf<1, 501>>().toEqualTypeOf<1[]>();
        expectTypeOf<TupleOf<1, -1>>().toBeNever();
        expectTypeOf<TupleOf<1, 1.5>>().toBeNever();
        expectTypeOf<TupleOf<1, 1e-7>>().toBeNever();
        expectTypeOf<TupleOf<1, never>>().toBeNever();
    });

    it("keeps any, never and object items", () => {
        expectTypeOf<TupleOf<any, 1>>().toEqualTypeOf<[any]>();
        expectTypeOf<TupleOf<never, 1>>().toEqualTypeOf<[never]>();
        type Row = { readonly a?: 1; [key: string]: unknown };
        expectTypeOf<TupleOf<Row, 1>>().toEqualTypeOf<[Row]>();
    });
});
