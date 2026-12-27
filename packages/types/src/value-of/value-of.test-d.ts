/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { ValueOf } from "../index.js";

describe("ValueOf", () => {
    it("gives the values of an object", () => {
        expectTypeOf<
            ValueOf<{ readonly open: "O"; readonly closed: "C" }>
        >().toEqualTypeOf<"O" | "C">();
        expectTypeOf<ValueOf<{ a?: string }>>().toEqualTypeOf<
            string | undefined
        >();
    });

    it("gives the items of an array", () => {
        expectTypeOf<ValueOf<readonly [1, 2]>>().toEqualTypeOf<1 | 2>();
    });

    it("handles unions, index signatures, any and never", () => {
        expectTypeOf<ValueOf<{ a: 1 } | { b: 2 }>>().toEqualTypeOf<1 | 2>();
        expectTypeOf<
            ValueOf<{ [key: string]: number }>
        >().toEqualTypeOf<number>();
        expectTypeOf<ValueOf<any>>().toBeAny();
        expectTypeOf<ValueOf<never>>().toBeNever();
    });
});
