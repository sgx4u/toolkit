/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { NonEmptyArray } from "../index.js";

describe("NonEmptyArray", () => {
    it("needs one item", () => {
        expectTypeOf<["a"]>().toExtend<NonEmptyArray<string>>();
        expectTypeOf<[]>().not.toExtend<NonEmptyArray<string>>();
        expectTypeOf<string[]>().not.toExtend<NonEmptyArray<string>>();
        expectTypeOf<NonEmptyArray<string>[0]>().toEqualTypeOf<string>();
    });

    it("takes unions, any, never and object items", () => {
        expectTypeOf<NonEmptyArray<1 | 2>[0]>().toEqualTypeOf<1 | 2>();
        expectTypeOf<NonEmptyArray<any>[0]>().toBeAny();
        expectTypeOf<NonEmptyArray<never>[0]>().toBeNever();
        type Row = { readonly a?: 1; [key: string]: unknown };
        expectTypeOf<NonEmptyArray<Row>[0]>().toEqualTypeOf<Row>();
    });

    it("has a read-only form", () => {
        expectTypeOf<Readonly<NonEmptyArray<1>>>().toEqualTypeOf<
            readonly [1, ...1[]]
        >();
    });
});
